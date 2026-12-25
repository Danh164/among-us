import {cloudStats} from '../stats-cloud.js'
import {statsHandler} from '../stats-http.js'

export default statsHandler(cloudStats,process.env.STATS_ADMIN_KEY)
