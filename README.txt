多益 700 分每日 20 題衝刺 App（v3.0）
========================================

【檔案清單】（全部放在同一層資料夾）
index.html        主程式
web-engine.js     網路抓題引擎（v3 新增）
opencc-cn2t.js    簡體轉繁體（v3 新增，抓題時才載入；OpenCC，MIT／Apache-2.0）
questions.json    隨附擴充題包 39 題
manifest.json、sw.js、icon-192.png、icon-512.png

【更新已上架的網站】
用同一個 Netlify 網站重新上傳整個資料夾。網址不變，手機裡的作答紀錄就會保留。
換了網址等於新的 App，紀錄不會跟過去；要換網址請先到「設定」匯出備份，再到新網址匯入。

【網路抓題怎麼用】
「題庫」分頁 → ① 網路抓題出題 → 勾題型、選題數 → 開始抓題。
20 題大約半分鐘到一分鐘。可設定「未做新題少於 N 題時自動補」。
來源：
- Tatoeba 例句庫（https://tatoeba.org），CC BY 2.0 FR／CC0
- Simple English Wikipedia（https://simple.wikipedia.org），CC BY-SA 4.0
每題詳解下方都有原句出處連結，若公開分享題目請保留。

【限制】
- 題目由程式依規則產生，非官方試題。句子偏一般英語，商務情境比真題少。
- 偶爾會有不理想的題目，作答後按「刪除這題」就不會再抓回。
- 推估分數僅供參考，不是官方換算；網路抓題不計入推估。
- 直接在電腦點開 index.html 也能抓題，但 questions.json 要部署後才會自動載入。

【貼上題目匯入】
「題庫」→ ③，可直接貼純文字：
1. The report ____ by Friday.
(A) finish (B) finished (C) must be finished (D) finishing
答案：C
