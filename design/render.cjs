// Optional. Install @napi-rs/canvas with Node.js to re-export the layered watch artwork.
const fs=require('node:fs'),path=require('node:path'),paint=require('./art.js');
for(let layer of ['face','bell','striker','shine','icon']){
  for(let i=0;i<(layer==='icon'?1:7);i++){
    const output=layer==='icon'?'AppScope/resources/base/media/app_icon.png':
      'entry/src/main/resources/base/media/'+layer+'_'+i+'.png';
    fs.writeFileSync(path.join(__dirname,'..',output),paint(layer,i,layer==='icon'?1.28:1.6));
  }
}
