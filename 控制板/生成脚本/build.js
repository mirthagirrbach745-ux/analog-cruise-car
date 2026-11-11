// 把布局数据和脚本塞进页面：wiring_artifact.html（发布用）+ wiring_full.html（本地双击打开用）
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/wiring.html', 'utf8');
const data = fs.readFileSync(__dirname + '/layout.json', 'utf8');
const js = fs.readFileSync(__dirname + '/wiring.js', 'utf8');
const body = html.replace('<!--DATA-->', () => '<script>window.LAYOUT=' + data + ';</script>').replace('<!--SCRIPT-->', () => '<script>\n' + js + '</script>');
fs.writeFileSync(__dirname + '/wiring_artifact.html', body);
const cut = body.indexOf('</style>') + '</style>'.length;   // <title>、字体和样式放进 <head>
const head = '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>body{margin:0}[hidden]{display:none!important}:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}</style>\n';
fs.writeFileSync(__dirname + '/wiring_full.html', head + body.slice(0, cut) + '\n</head>\n<body>\n' + body.slice(cut) + '\n</body>\n</html>\n');
console.log('built', body.length, 'chars');
