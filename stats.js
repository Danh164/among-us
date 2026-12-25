import {createHash,randomUUID} from 'node:crypto'

export const visitGap=30*60*1000
export const expiry=45000
export const validId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)

const schema=[
  `CREATE TABLE IF NOT EXISTS visits(
    visitor TEXT NOT NULL, started INTEGER NOT NULL, seen INTEGER NOT NULL,
    name TEXT, activeMs INTEGER NOT NULL DEFAULT 0, playMs INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(visitor,started))`,
  `CREATE TABLE IF NOT EXISTS presence(
    visitor TEXT NOT NULL, stream TEXT NOT NULL, seen INTEGER NOT NULL, playing INTEGER NOT NULL,
    PRIMARY KEY(visitor,stream))`,
  'CREATE INDEX IF NOT EXISTS presence_time ON presence(seen)',
  `CREATE TABLE IF NOT EXISTS entries(
    visitor TEXT NOT NULL, member TEXT NOT NULL, round INTEGER NOT NULL,
    started INTEGER NOT NULL, map TEXT, PRIMARY KEY(visitor,member,round))`,
  'CREATE INDEX IF NOT EXISTS entries_visit ON entries(visitor,started)'
]
const latest='(SELECT max(started) FROM visits WHERE visitor=:id)'

// One transaction advances the shared clock once for all tabs, then changes
// the tab's presence. An overlapping home tab can never double play time.
function sample({id,stream,active,playing=false,name=null,member,round,map},now){
  const args={id:createHash('sha256').update(id).digest('hex').slice(0,24),now}
  const statements=[]
  if(active)statements.push({
    sql:`INSERT INTO visits(visitor,started,seen) SELECT :id,:now,:now
      WHERE NOT EXISTS(SELECT 1 FROM visits WHERE visitor=:id AND started=${latest} AND seen>:since)`,
    args:{...args,since:now-visitGap}
  })
  statements.push(
    {sql:'DELETE FROM presence WHERE seen<:cutoff',args:{cutoff:now-expiry}},
    {sql:`UPDATE visits SET
       activeMs=activeMs+CASE WHEN EXISTS(SELECT 1 FROM presence WHERE visitor=:id) THEN :now-seen ELSE 0 END,
       playMs=playMs+CASE WHEN EXISTS(SELECT 1 FROM presence WHERE visitor=:id AND playing=1) THEN :now-seen ELSE 0 END,
       seen=:now, name=coalesce(:name,name)
     WHERE visitor=:id AND started=${latest} AND seen<=:now
       AND (:active=1 OR EXISTS(SELECT 1 FROM presence WHERE visitor=:id AND stream=:stream))`,
     args:{...args,name,active:Number(active),stream}}
  )
  if(active){
    statements.push({
      sql:`INSERT INTO presence(visitor,stream,seen,playing) VALUES(:id,:stream,:now,:playing)
        ON CONFLICT(visitor,stream) DO UPDATE SET seen=:now,playing=:playing WHERE seen<=:now`,
      args:{...args,stream,playing:Number(playing)}
    })
    if(member)statements.push({
      sql:`INSERT OR IGNORE INTO entries(visitor,member,round,started,map) VALUES(:id,:member,:round,${latest},:map)`,
      args:{id:args.id,member,round,map}
    })
  }else statements.push({sql:'DELETE FROM presence WHERE visitor=:id AND stream=:stream AND seen<=:now',args:{...args,stream}})
  return statements
}

export function createStats(db){
  let ready
  function init(){
    return ready??=db.batch(schema,'write').catch(e=>{ready=null;throw e})
  }
  async function record(event,now=Date.now()){
    if(!validId(event.id))return
    await init()
    await db.batch(sample(event,now),'write')
  }
  async function report({visitor='',search='',offset=0}={},now=Date.now()){
    await init()
    if(visitor){
      const result=await db.execute({
        sql:`SELECT v.started,v.seen,v.name,v.activeMs,v.playMs,
          count(CASE WHEN e.round=0 THEN 1 END) rooms,count(CASE WHEN e.round>0 THEN 1 END) games,
          group_concat(DISTINCT e.map) maps
          FROM visits v LEFT JOIN entries e USING(visitor,started)
          WHERE v.visitor=? GROUP BY v.started ORDER BY v.started DESC LIMIT 51 OFFSET ?`,
        args:[visitor,offset]
      })
      return {visits:result.rows.slice(0,50),more:result.rows.length>50}
    }
    const [totals,players]=await db.batch([
      {sql:`SELECT count(DISTINCT visitor) players,count(*) visits,
        coalesce(sum(playMs),0) playMs,(SELECT count(*) FROM entries WHERE round>0) games,
        (SELECT count(DISTINCT visitor) FROM presence WHERE seen>=?) online FROM visits`,args:[now-expiry]},
      {sql:`WITH people AS (
          SELECT visitor,min(started) firstSeen,max(seen) lastSeen,count(*) visits,
            sum(activeMs) activeMs,sum(playMs) playMs,
            (SELECT name FROM visits n WHERE n.visitor=v.visitor AND n.name IS NOT NULL ORDER BY started DESC LIMIT 1) name
          FROM visits v GROUP BY visitor
        ), counts AS (
          SELECT visitor,sum(round=0) rooms,sum(round>0) games FROM entries GROUP BY visitor
        ), live AS (
          SELECT visitor,max(playing) playing FROM presence WHERE seen>=? GROUP BY visitor
        )
        SELECT p.*,coalesce(c.rooms,0) rooms,coalesce(c.games,0) games,l.playing
        FROM people p LEFT JOIN counts c USING(visitor) LEFT JOIN live l USING(visitor)
        WHERE instr(p.visitor,?) OR instr(lower(coalesce(p.name,'Khách')),lower(?))
        ORDER BY p.lastSeen DESC,p.visitor LIMIT 51 OFFSET ?`,args:[now-expiry,search.toLowerCase(),search,offset]}
    ],'read')
    return {totals:totals.rows[0],players:players.rows.slice(0,50),more:players.rows.length>50}
  }
  return {record,report}
}

// Only server-confirmed room membership and phase transitions count.
// Reusing the player on resume preserves its unique membership key.
export function observePlayer(stats,visitor,player,room){
  if(!stats||!validId(visitor?.id)||player.bot)return
  const stream=randomUUID()
  const member=player.statsMember??=randomUUID()
  let visible=visitor.visible!==false,active=false,phase,round=-1,queue=Promise.resolve()
  function write(event){
    const now=Date.now()
    queue=queue.then(()=>stats.record({id:visitor.id,stream,...event},now))
      .catch(()=>{round=-1})
  }
  function refresh(force=false){
    if(!visible||!player.online||player.left){
      if(active)write({active:false})
      active=false
      return
    }
    const playing=['play','meeting','tally'].includes(room.phase)
    if(active&&!force&&phase===room.phase&&round!==-1)return
    active=true
    phase=room.phase
    const event={active,name:player.name,playing}
    if(round===-1)write({...event,member,round:0,map:null})
    const next=playing?room.round:0
    if(next&&next!==round)write({...event,member,round:next,map:room.mapId})
    else if(round!==-1)write(event)
    round=next
  }
  refresh()
  return {
    refresh,
    visibility(on){if(visible!==on){visible=on;refresh()}},
    close(){visible=false;refresh();return queue}
  }
}
