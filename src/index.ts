import fastify from "fastify";
import healthRoute from "./routes/health";
import conversationRoute from "./routes/conversations";
import statsRoute from "./routes/stats";
import chatRoute from "./routes/chat";
import { env } from "./config/env";
import fastifyCors from "@fastify/cors";



const start = async ()=> {
    const app = fastify({logger:true});

    await app.register(fastifyCors, {origin:true});
    app.register(healthRoute)
    app.register(conversationRoute)
    app.register(statsRoute)
    app.register(chatRoute)

    app.listen({port:env.PORT}, function(err, address){
        if(err){
            app.log.error(err)
            process.exit(1)
        }
    })
}
start();
