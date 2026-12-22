// Fixed development acceptance cases. Exercises the actual mixer, not a copied parser.
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source = fs.readFileSync(new URL('../src/audio.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const cases = [
  ['missing values', [null, null, null, null], [80,80,80]],
  ['empty values', ['', '', '', ''], [80,80,80]],
  ['whitespace values', [null, ' ', '\t', '\n'], [80,80,80]],
  ['boolean values', [null, false, true, false], [80,80,80]],
  ['array values', [null, [], [25], []], [80,80,80]],
  ['object values', {}, [80,80,80]],
  ['saved levels', ['on','25','50','75'], [25,50,75]],
  ['intentional silence', ['on','0','0','0'], [0,0,0]],
  ['out of range', ['on',-1,101,'bad'], [80,80,80]],
  ['numeric levels', ['on',10,20,30], [10,20,30]],
  ['dictionary storage', {vrMute:'on',vrLevelMusic:'15',vrLevelEngine:'35',vrLevelEffects:'55'}, [15,35,55]],
  ['mute retained', ['off','80','80','80'], [80,80,80], false],
];
let passed = 0;
for (const [name, data, expected, enabled = true] of cases) {
  const bridge = { initialize: async () => {}, platform: {id:'playgama',on(){}}, advertisement:{on(){}}, EVENT_NAME:{}, storage:{get:async()=>data}, setGameLoadingProgress(){} };
  const context = vm.createContext({exports:{}, window:{bridge,addEventListener(){}}, document:{hidden:false,addEventListener(){}}, performance, console});
  vm.runInContext(compiled, context);
  await context.exports.initAudio();
  const mixer = context.exports.mixer;
  const actual = mixer.channels.map(ch => mixer.level(ch));
  const ok = JSON.stringify(actual) === JSON.stringify(expected) && mixer.enabled === enabled;
  passed += Number(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(actual)}`);
}
console.log(`AUDIO_SETTINGS_SCORE=${passed}/${cases.length}`);
process.exitCode = passed === cases.length ? 0 : 1;
