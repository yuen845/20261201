// 語法檢查：逐段累加用 vm 模組解析（模組語法、可處理 return 以外錯誤）
const fs = require('fs');                                           // 檔案系統
const vm = require('vm');                                           // VM 模組
const s = fs.readFileSync('C:/Users/USER/Desktop/20261201/sketch.js', 'utf8'); // 讀原始碼
const lines = s.split('\n');                                        // 分行
// 用新 vm.SourceTextModule 不可用，改以 vm.compileFunction 與 module wrapper
let lo = 1, hi = lines.length, bad = -1;                            // 搜尋範圍
while (lo <= hi) {                                                  // 二分
  const mid = Math.floor((lo + hi) / 2);                            // 中點
  const frag = lines.slice(0, mid).join('\n').replace(/^import .*$/m, 'const THREE={};'); // 前半段
  try { vm.compileFunction(frag, [], { parsingContext: vm.createContext({}) }); lo = mid + 1; } // 解析
  catch (e) { bad = mid; hi = mid - 1; }                            // 失敗：往左
}
console.log('first bad line:', bad);                                // 印出
if (bad > 0) {                                                      // 有找到
  for (let i = Math.max(0, bad - 6); i < Math.min(lines.length, bad + 3); i++) { // 前後內容
    console.log((i + 1) + ': ' + lines[i]);                         // 行號＋內容
  }
}
