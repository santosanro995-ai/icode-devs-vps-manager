module.exports={
  host:process.env.HOST||"127.0.0.1",
  port:Number(process.env.PORT||8787),
  railway:"https://backboard.railway.com/graphql/v2",
  timeout:30000
};