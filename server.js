// 極簡靜態檔案伺服器（UTF-8 版）
const http = require('http');                                  // 引入 http 模組
const fs = require('fs');                                      // 引入檔案系統模組
const path = require('path');                                  // 引入路徑模組

const root = __dirname;                                        // 專案根目錄
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' }; // MIME 對照表（含 UTF-8）

http.createServer((req, res) => {                              // 建立伺服器
  let p = req.url.split('?')[0];                               // 去掉查詢字串
  if (p === '/') p = '/index.html';                            // 首頁
  const file = path.join(root, decodeURIComponent(p));         // 對應實體檔案
  fs.readFile(file, (err, data) => {                           // 讀取檔案
    if (err) { res.writeHead(404); res.end('Not Found'); return; } // 找不到就 404
    res.writeHead(200, {                                       // 回應標頭
      'Content-Type': types[path.extname(file)] || 'application/octet-stream', // 依副檔名
      'Cache-Control': 'no-store, must-revalidate',              // 禁止快取（改檔立刻生效）
      'Access-Control-Allow-Origin': '*'                         // 允許跨域
    });
    res.end(data);                                             // 回傳內容
  });
}).listen(8765, () => console.log('Server: http://localhost:8765')); // 監聽 8765 埠
