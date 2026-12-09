const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const file='zombicide_nova_partida_8_9_v6.html',source=fs.readFileSync(file,'utf8');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const scripts=[...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
const assignments={},declarations={},functions=[];let nodes=0;
function inc(map,k,line){(map[k]??=[]).push(line);}
function walk(node,offset){if(!node||typeof node!=='object')return;nodes++;
 if(node.type==='AssignmentExpression'&&node.left.type==='Identifier'&&['FunctionExpression','ArrowFunctionExpression'].includes(node.right.type))inc(assignments,node.left.name,node.loc.start.line+offset);
 if(node.type==='FunctionDeclaration'&&node.id){inc(declarations,node.id.name,node.loc.start.line+offset);functions.push({name:node.id.name,line:node.loc.start.line+offset});}
 for(const [key,value] of Object.entries(node)){if(['loc','start','end'].includes(key))continue;if(Array.isArray(value))for(const child of value)if(child?.type)walk(child,offset);else{}else if(value?.type)walk(value,offset);}
}
for(const m of scripts){const content=m[1],offset=source.slice(0,m.index+m[0].indexOf(content)).split('\n').length-1;walk(acorn.parse(content,{ecmaVersion:'latest',locations:true,sourceType:'script'}),offset);}
const lines=source.split(/\r?\n/),keys=['function save','function normalizeGameState','function normalizeSurvivor','function undoSnapshot','function undoTransaction','function wireInventorySlot','function openBackpack','function skillRecord','function automaticYellow','function combatAutomatic','function combatD6','const baseURL','const characterBase','function usableFromBackpack','const undoStatic','function storeFutureDecks','function applySkillState'];
const evidence=keys.flatMap(key=>lines.flatMap((line,i)=>line.includes(key)?[{key,line:i+1,excerpt:line.trim().slice(0,850)}]:[]));
const artifacts=fs.readdirSync('.').filter(f=>/^zombicide.*\.html$/.test(f)).map(file=>({file,bytes:fs.statSync(file).size,sha256:sha(file)}));
const result={file,bytes:Buffer.byteLength(source),lines:lines.length,scripts:scripts.length,scriptBytes:scripts.reduce((n,m)=>n+Buffer.byteLength(m[1]),0),styleBlocks:[...source.matchAll(/<style\b/g)].length,functionDeclarations:functions.length,functionAssignments:Object.values(assignments).reduce((n,a)=>n+a.length,0),reassignedFunctions:Object.entries(assignments).filter(([,a])=>a.length>1).sort((a,b)=>b[1].length-a[1].length).map(([name,lines])=>({name,count:lines.length,lines})),evidence,artifacts};
result.importAndStorage=['id="import"','id="file"','loadPrefs(JSON.parse','gameKey='].map(key=>{const i=source.indexOf(key);return{key,line:i>=0?source.slice(0,i).split('\n').length:null,excerpt:i>=0?source.slice(Math.max(0,i-80),i+240):null};});
fs.writeFileSync('revisao_paralela/inspecao_estatica.json',JSON.stringify(result,null,2));console.log(JSON.stringify({bytes:result.bytes,lines:result.lines,scripts:result.scripts,functionDeclarations:result.functionDeclarations,functionAssignments:result.functionAssignments,reassignedFunctions:result.reassignedFunctions.slice(0,10)},null,2));
