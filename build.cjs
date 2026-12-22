'use strict'
const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8')
const bundled = read('game.html')
  .replace(/<link rel="stylesheet" href="([\w.-]+\.css)">/g,(_,file)=>'<style>\n'+read(file)+'\n</style>')
  .replace(/<script src="(src\/[\w.-]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
const releaseId = require('node:crypto').createHash('sha256').update(bundled).digest('hex').slice(0,16)
const html = bundled.replace('</head>', '<meta name="game-release" content="'+releaseId+'">\n</head>')
if (/<script src=|<link rel="stylesheet"/.test(html)) throw Error('Not all resources are embedded')
for (const file of ['index.html','dist/Where Lilies Bloom.html','release/index.html']) {
  const target=path.join(__dirname,file)
  fs.mkdirSync(path.dirname(target),{recursive:true})
  fs.writeFileSync(target,html)
}
