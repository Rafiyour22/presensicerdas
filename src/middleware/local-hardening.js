'use strict';
module.exports=function(app){
 app.disable('x-powered-by');
 app.use((req,res,next)=>{
  res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(self), microphone=(), geolocation=()'});
  if(req.path.startsWith('/api/')||req.path==='/'||req.path.endsWith('.html'))res.set('Cache-Control','no-store');
  if(req.path.startsWith('/api/')&&!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('origin')!==process.env.PC_ORIGIN)return res.status(403).json({message:'Origin tidak diizinkan.'});
  next();
 });
 app.get('/favicon.ico',(req,res)=>res.sendFile(require('node:path').join(__dirname,'../../public/favicon.ico')));
};
