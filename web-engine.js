/* 網路抓題引擎 v3
 * 從開放授權的公開語料抓真實英文句子／短文，在瀏覽器內自動轉成選擇題。
 *   - Tatoeba（句子＋中譯，CC BY 2.0 FR／CC0）https://tatoeba.org
 *   - Simple English Wikipedia（短文，CC BY-SA 4.0）https://simple.wikipedia.org
 * 不需金鑰、不需後端。出題規則寧缺勿濫：不能確定只有一個正解的句子會直接丟掉。
 */
(function (root) {
  'use strict';

  const TATOEBA = 'https://api.tatoeba.org/v1/sentences';
  const WIKI = 'https://simple.wikipedia.org/w/api.php';
  const GAP_MS = 350;        // 每次請求間隔，避免造成對方伺服器負擔
  const TIMEOUT_MS = 20000;
  const BLANK = '______';

  // ---------- 1. 核心字彙：單字|詞性|中文（中文用來核對譯文語意，確定考的是商務意思） ----------
  const VOCAB = `
invoice|n|發票,帳單
receipt|n|收據,發票
refund|n|退款,退錢
discount|n|折扣,打折,優惠
budget|n|預算
contract|n|合約,合同,契約
warranty|n|保固,保修,保證書
deadline|n|截止,期限
salary|n|薪水,薪資,工資
profit|n|利潤,獲利,盈利
customer|n|顧客,客戶,客人
employee|n|員工,雇員,職員
colleague|n|同事
applicant|n|申請人,申請者,應徵者
candidate|n|候選人,應徵者
secretary|n|秘書,祕書
accountant|n|會計
manager|n|經理
passenger|n|乘客,旅客
passport|n|護照
luggage|n|行李
reservation|n|預訂,預約,訂位
schedule|n|時間表,日程,行程,計畫
appointment|n|約會,預約,約
conference|n|會議
meeting|n|會議,開會,會
headquarters|n|總部
factory|n|工廠
warehouse|n|倉庫
equipment|n|設備,裝備,器材
furniture|n|家具,傢俱
document|n|文件
signature|n|簽名,簽字
brochure|n|小冊子,手冊
advertisement|n|廣告
insurance|n|保險
loan|n|貸款
interest|n|興趣,利息
tax|n|稅
insurance|n|保險
experience|n|經驗,經歷
knowledge|n|知識
opportunity|n|機會
solution|n|解決,方法,辦法
suggestion|n|建議
opinion|n|意見,看法
permission|n|許可,允許,同意
responsibility|n|責任
influence|n|影響
improvement|n|改善,進步,改進
increase|n|增加,增長,上升
shortage|n|短缺,不足,缺乏
traffic|n|交通
flight|n|班機,航班,飛機
departure|n|出發,離開,起飛
destination|n|目的地
neighborhood|n|附近,社區,鄰里
prescription|n|處方
medicine|n|藥
vacation|n|假期,度假,休假
cancel|v|取消
postpone|v|延期,推遲,延後,延遲
confirm|v|確認,確定,證實
attend|v|參加,出席
arrange|v|安排
announce|v|宣布,宣佈,公布
approve|v|批准,同意,贊成
reject|v|拒絕
accept|v|接受
afford|v|負擔,買得起,承擔
borrow|v|借
repair|v|修理,修
replace|v|取代,更換,代替,替換
deliver|v|送,遞送,交付
purchase|v|購買,買
hire|v|雇用,僱用,聘,雇
resign|v|辭職
retire|v|退休
apply|v|申請,應用,適用
complain|v|抱怨,投訴
apologize|v|道歉
recommend|v|推薦,建議
suggest|v|建議
explain|v|解釋,說明
describe|v|描述,形容
discuss|v|討論
negotiate|v|談判,協商
translate|v|翻譯
improve|v|改善,提高,改進,進步
reduce|v|減少,降低
expand|v|擴大,擴展,擴張,膨脹
achieve|v|達到,實現,達成,完成
avoid|v|避免,避開
prevent|v|防止,阻止,預防
protect|v|保護
provide|v|提供
require|v|需要,要求
remind|v|提醒
inform|v|通知,告訴,告知
install|v|安裝
examine|v|檢查
estimate|v|估計,預估
compare|v|比較
combine|v|結合,合併
complete|v|完成
submit|v|提交,繳交,交
sign|v|簽
rent|v|租
invest|v|投資
manage|v|管理,設法
solve|v|解決
decide|v|決定
depart|v|出發,離開,啟程
arrive|v|到,抵達
available|a|有空,可用,可以,供應,提供
expensive|a|貴
affordable|a|負擔得起,便宜,實惠
convenient|a|方便
comfortable|a|舒服,舒適
confident|a|自信,信心,有把握
dangerous|a|危險
delicious|a|好吃,美味
different|a|不同,不一樣
efficient|a|效率,高效
essential|a|必要,不可或缺,必須,重要
familiar|a|熟悉
financial|a|財務,金融,經濟,財政
foreign|a|外國,國外
grateful|a|感謝,感激
honest|a|誠實,老實
important|a|重要
impossible|a|不可能
impressive|a|印象深刻,令人印象
necessary|a|必要,需要,必須
nervous|a|緊張
official|a|正式,官方
patient|a|耐心,有耐性
polite|a|禮貌
popular|a|受歡迎,流行,歡迎
previous|a|以前,之前,先前,上一
private|a|私人,私下,私立
qualified|a|資格,合格,勝任
recent|a|最近,近來
reliable|a|可靠
responsible|a|負責,責任
satisfied|a|滿意,滿足
similar|a|相似,類似
sufficient|a|足夠,充足,充分
urgent|a|緊急,急
useful|a|有用
valuable|a|寶貴,珍貴,有價值,貴重
immediately|r|立刻,立即,馬上
recently|r|最近
frequently|r|經常,時常,頻繁
carefully|r|小心,仔細,認真
finally|r|終於,最後
gradually|r|逐漸,漸漸
probably|r|可能,大概,也許
suddenly|r|突然,忽然
completely|r|完全,徹底
usually|r|通常,平常
quickly|r|快,迅速,很快
unfortunately|r|不幸,可惜,遺憾
exactly|r|正好,確切,究竟,到底,準確,完全`;

  // ---------- 2. 詞性家族：每組四個詞性清楚的字 ----------
  const FAMILY = `
success:n:成功|succeed:v:成功|successful:a:成功的|successfully:r:成功地
decision:n:決定|decide:v:決定|decisive:a:果斷的|decisively:r:果斷地
difference:n:差異|differ:v:不同|different:a:不同的|differently:r:不同地
importance:n:重要性|important:a:重要的|importantly:r:重要地|import:v:進口
patience:n:耐心|patient:a:有耐心的|patiently:r:耐心地|impatiently:r:不耐煩地
safety:n:安全|save:v:拯救；節省|safe:a:安全的|safely:r:安全地
care:v:在乎|careful:a:小心的|carefully:r:小心地|carefulness:n:謹慎
beauty:n:美|beautify:v:美化|beautiful:a:美麗的|beautifully:r:優美地
danger:n:危險|endanger:v:危及|dangerous:a:危險的|dangerously:r:危險地
confidence:n:信心|confide:v:吐露|confident:a:有自信的|confidently:r:自信地
convenience:n:便利|convenient:a:方便的|conveniently:r:方便地|inconveniently:r:不便地
necessity:n:必要性|necessitate:v:使成為必要|necessary:a:必要的|necessarily:r:必然地
responsibility:n:責任|respond:v:回應|responsible:a:負責的|responsibly:r:負責任地
possibility:n:可能性|possible:a:可能的|possibly:r:可能地|impossibly:r:不可能地
ability:n:能力|enable:v:使能夠|able:a:能夠的|ably:r:能幹地
strength:n:力量|strengthen:v:加強|strong:a:強的|strongly:r:強烈地
explanation:n:解釋|explain:v:解釋|explanatory:a:說明的|explainable:a:可解釋的
agreement:n:協議；同意|agree:v:同意|agreeable:a:令人愉快的|agreeably:r:愉快地
competition:n:競爭|compete:v:競爭|competitive:a:有競爭力的|competitively:r:有競爭力地
creation:n:創造|create:v:創造|creative:a:有創意的|creatively:r:有創意地
economy:n:經濟|economize:v:節約|economic:a:經濟的|economically:r:經濟上
education:n:教育|educate:v:教育|educational:a:教育的|educationally:r:教育上
finance:x:財務|financial:a:財務的|financially:r:財務上|financing:x:融資
frequency:n:頻率|frequent:a:頻繁的|frequently:r:頻繁地|infrequent:a:不頻繁的
honesty:n:誠實|honest:a:誠實的|honestly:r:誠實地|dishonestly:r:不誠實地
politeness:n:禮貌|polite:a:有禮貌的|politely:r:有禮貌地|impolitely:r:無禮地
popularity:n:受歡迎程度|popularize:v:推廣|popular:a:受歡迎的|popularly:r:普遍地
production:n:生產|produce:v:生產|productive:a:有生產力的|productively:r:有成效地
profession:n:職業|profess:v:聲稱|professional:a:專業的|professionally:r:專業地
quickness:n:迅速|quicken:v:加快|quick:a:快速的|quickly:r:快速地
reality:n:現實|realize:v:了解；實現|real:a:真實的|really:r:真正地
satisfaction:n:滿意|satisfy:v:使滿意|satisfactory:a:令人滿意的|satisfactorily:r:令人滿意地
significance:n:重要性|signify:v:表示|significant:a:重大的|significantly:r:顯著地
silence:n:沉默|silent:a:安靜的|silently:r:安靜地|silencer:x:消音器
suggestion:n:建議|suggest:v:建議|suggestive:a:暗示的|suggestively:r:暗示地
advice:n:建議|advise:v:建議|advisory:a:顧問的|advisedly:r:深思熟慮地
description:n:描述|describe:v:描述|descriptive:a:描述的|descriptively:r:描述性地
attraction:n:吸引力|attract:v:吸引|attractive:a:有吸引力的|attractively:r:吸引人地
electricity:n:電|electrify:v:使通電|electrical:a:電的|electrically:r:以電力
health:n:健康|heal:v:治癒|healthy:a:健康的|healthily:r:健康地
technology:x:科技|technological:a:科技的|technologically:r:科技上|technologist:x:技術專家
extremity:n:極端|extreme:a:極端的|extremely:r:極度地|extremes:x:極端（複數名詞）
completion:x:完成|completeness:x:完整性|completely:r:完全地|completing:x:完成（V-ing）
absolute:a:絕對的|absolutely:r:絕對地|absoluteness:n:絕對|absolve:v:赦免
fluency:n:流利|fluent:a:流利的|fluently:r:流利地|influence:v:影響
immediacy:n:即時性|immediate:a:立即的|immediately:r:立即地|mediate:v:調解
generality:n:普遍性|generalize:v:概括|general:a:一般的|generally:r:一般地
regularity:n:規律性|regularize:v:使規律|regular:a:規律的|regularly:r:定期地`;

  // ---------- 3. 固定搭配：前段|正解|干擾|中文   （正規式，{s}=字尾變化） ----------
  const COLLO = `
responsible|for|of,to,with|對……負責
interested|in|on,at,for|對……感興趣
capable|of|to,for,with|有能力做……
aware|of|on,to,at|意識到……
similar|to|with,of,for|與……相似
satisfied|with|on,to,at|對……滿意
different|from|with,of,by|與……不同
instead|of|to,for,with|代替；而不是
according|to|with,of,for|根據……
belong{s}|to|with,for,of|屬於……
depend{s}|on|of,at,with|取決於／依靠……
rely|on|of,at,with|依賴……
concentrate{s}|on|at,to,of|專注於……
consist{s}|of|for,by,at|由……組成
participate{s}|in|to,of,with|參與……
suffer{s}|from|by,at,to|受……之苦
apologize{s}|for|of,on,at|為……道歉
deal|with|to,of,by|處理……
due|to|of,with,by|由於……
in charge|of|for,with,on|負責／主管……
in spite|of|to,from,with|儘管……
on behalf|of|for,to,with|代表……
in addition|to|of,for,from|除……之外（還）
in front|of|to,from,with|在……前面
take part|in|on,to,at|參加……
took part|in|on,to,at|參加……
pay attention|to|at,on,for|注意……
looking forward|to|for,at,of|期待……
look forward|to|for,at,of|期待……
take advantage|of|to,from,at|利用……
regardless|of|to,from,with|不論……
famous|for|of,at,to|以……聞名
worried|about|of,to,at|擔心……
based|on|of,to,at|以……為基礎
filled|with|of,by,to|充滿……
equipped|with|of,to,at|配備……
accustomed|to|of,with,for|習慣於……
graduated|from|of,by,to|畢業於……
object{s}|to|at,of,for|反對……
prefer{s} \\w+|to|than,of,for|比起……更喜歡
in accordance|with|to,of,by|依照……
get rid|of|from,to,with|擺脫……
run out|of|from,to,with|用完……
ran out|of|from,to,with|用完……
under|construction|constructive,construct,constructing|施工中
in|advance|advanced,advancing,advancement|事先
in|person|personal,personally,personality|親自`;

  const SUBJ = "(?:I|he|she|it|we|they|you|there|the|his|her|my|our|their|this)";
  // ---------- 4. 文法規則：q=查詢字串；re 需有 (前)(答案)(後) 三組 ----------
  const GRAMMAR = [
    { q: 'although', re: new RegExp(`^(.*?\\b|)(although)( ${SUBJ} .+)$`, 'i'), d: ['despite', 'because of', 'during'], no: / but /i, why: '空格後是完整子句（主詞＋動詞），需用連接詞 although「雖然」。despite、because of、during 都是介系詞，後面只能接名詞或動名詞。' },
    { q: '"even though"', re: new RegExp(`^(.*?\\b|)(even though)( ${SUBJ} .+)$`, 'i'), d: ['in spite of', 'because of', 'during'], why: '空格後是完整子句，需用連接詞 even though「即使／雖然」。其餘選項都是介系詞（片語），後面只能接名詞。' },
    { q: 'despite', re: /^(.*?\b|)(despite)( (?:the|his|her|my|our|their|its|all) (?!fact).+)$/i, d: ['although', 'because', 'while'], why: '空格後是名詞片語，需用介系詞 despite「儘管」。although、because、while 是連接詞，後面要接完整子句。' },
    { q: '"because of"', re: /^(.*?\b|)(because of)( (?:the|his|her|my|our|their|its|a|an|bad|heavy) .+)$/i, d: ['because', 'although', 'so that'], why: '空格後是名詞片語，需用介系詞片語 because of「因為」。because、although、so that 都要接完整子句。' },
    { q: 'because', re: new RegExp(`^(.*?\\b)(because)( (?:I|he|she|we|they) .+)$`), d: ['because of', 'despite', 'during'], why: '空格後是完整子句，需用連接詞 because「因為」。because of、despite、during 後面只能接名詞或動名詞。' },
    { q: 'during', re: /^(.*?\b)(during)( (?:the|his|her|my|our|their|summer|winter|lunch) .+)$/i, d: ['while', 'although', 'because'], why: '空格後是名詞片語，需用介系詞 during「在……期間」。while、although、because 是連接詞，後面要接完整子句。' },
    { q: 'while', re: /^(.*?\b|)(while)( (?:I|he|she|we|they|you) (?:am|is|are|was|were) .+)$/i, d: ['during', 'despite', 'because of'], why: '空格後是完整子句，需用連接詞 while「當……的時候」。其餘選項都是介系詞，只能接名詞。' },
    { q: 'unless', re: /^(.*?\b|)(unless)( (?:I|he|she|we|they|you|it) .+)$/i, d: ['without', 'despite', 'instead of'], why: '空格後是完整子句，需用連接詞 unless「除非」。without、despite、instead of 都是介系詞。' },
    { q: 'whose', re: /^(.*?\b\w+,? )(whose)( \w+ .+[.])$/, d: ['who', 'whom', 'which'], no: /know|wonder|ask|tell|sure|idea|matter|care/i, why: '空格後接名詞，表示「某人／某物的」，需用關係代名詞所有格 whose。' },
    { q: '"for years"|"for months"|"for hours"|"for weeks"|"for days"', re: /^(.*\b(?:have|has|'ve|'s) .*?\b)(for)( (?:\w+ ){0,2}(?:years|months|weeks|days|hours)\b.*)$/i, d: ['since', 'by', 'until'], why: '完成式＋for＋「一段時間」表示持續多久。since 後面接的是「時間起點」。' },
    { q: '"since then"|"since last"|"since monday"|"since childhood"|"since yesterday"', re: /^(.*\b(?:have|has|haven't|hasn't|'ve|'s) .*?\b)(since)( (?:last|yesterday|childhood|Monday|\d{4}).*)$/i, d: ['for', 'during', 'by'], why: '現在完成式＋since＋「時間起點」表示從那時持續到現在。for 後面接的是「一段時間」。' },
    { q: 'neither nor', re: /^(.*\bneither\b.+? )(nor)( .+)$/i, d: ['or', 'and', 'but'], why: '固定搭配 neither A nor B「既不……也不……」。' },
    { q: 'either or', re: /^((?:.*[^n])?\beither\b.+? )(or)( .+)$/i, d: ['nor', 'and', 'but'], why: '固定搭配 either A or B「不是……就是……」。' },
    { q: '"not only"', re: /^(.*\bnot only\b.+? )(but)( (?:also )?.+)$/i, d: ['and', 'or', 'nor'], why: '固定搭配 not only A but (also) B「不僅……而且……」。' },
    { q: '"such a"', re: /^(.*\b)(such)( an? .+)$/i, d: ['so', 'too', 'very'], no: /thing as/i, why: '「such＋a/an＋(形容詞)＋名詞」。so、too、very 不能直接放在 a/an 前面。' },
    { q: '"so * that"', re: /^(.*\b(?:is|was|are|were|am) )(so)( \w+ that .+)$/i, d: ['such', 'too', 'very'], why: '句型「so＋形容詞＋that 子句」表示「如此……以至於……」。' },
    { q: '"as * as"', re: /^(.*\bas (?:good|tall|old|big|fast|long|busy|much|many|expensive|important|easy|well|soon|hard|young|simple|quickly) )(as)( .+)$/i, d: ['than', 'like', 'so'], why: '同級比較固定搭配 as＋原級＋as「和……一樣」。' },
    { q: '"more * than"', re: /^(.*\b)(more)( (?:important|expensive|difficult|interesting|beautiful|popular|useful|dangerous|careful|comfortable|convenient|intelligent|slowly|carefully|quickly) than .+)$/i, d: ['most', 'much', 'very'], why: '後面有 than，需用比較級 more＋形容詞／副詞。most 是最高級，much、very 不能單獨構成比較級。' }
  ];

  // ---------- 5. 動詞型態：接 V-ing 或 to V ----------
  const FORMS = 'do doing did;make making made;go going went;take taking took;work working worked;write writing wrote;read reading reads;talk talking talked;speak speaking spoke;use using used;listen listening listened;play playing played;eat eating ate;watch watching watched;drink drinking drank;drive driving drove;travel traveling traveled;study studying studied;buy buying bought;sell selling sold;meet meeting met;see seeing saw;hear hearing heard;wait waiting waited;answer answering answered;pay paying paid;leave leaving left;visit visiting visited;learn learning learned;cook cooking cooked;walk walking walked;swim swimming swam;live living lived;help helping helped;change changing changed;get getting got;give giving gave;come coming came;move moving moved;open opening opened;start starting started;stop stopping stopped;finish finishing finished;find finding found;join joining joined;become becoming became;build building built;accept accepting accepted;clean cleaning cleaned;sing singing sang;think thinking thought;ask asking asked;tell telling told;call calling called;stay staying stayed'
    .split(';').map(s => s.split(' '));
  const VERBPAT = [
    ...['enjoy', 'enjoys', 'enjoyed', 'avoid', 'avoided', 'finish', 'finished', 'consider', 'considered', 'considering', 'mind'].map(h => ({ head: h, kind: 'ing' })),
    { head: 'forward to', kind: 'ing' },
    ...['decided', 'plan', 'planning', 'planned', 'hope', 'refused', 'managed', 'agreed', 'afford', 'promised', 'expect', 'want', 'offered'].map(h => ({ head: h, kind: 'to' }))
  ];

  const WIKI_TOPICS = ['Airport', 'Airline', 'Advertising', 'Bank', 'Budget', 'Business', 'Company', 'Computer', 'Contract', 'Corporation', 'Credit card', 'Currency', 'Customer', 'Economics', 'Electricity', 'E-mail', 'Employment', 'Engineering', 'Factory', 'Finance', 'Hotel', 'Hospital', 'Insurance', 'International trade', 'Internet', 'Inflation', 'Investment', 'Law', 'Library', 'Logistics', 'Management', 'Manufacturing', 'Marketing', 'Market', 'Money', 'Museum', 'Newspaper', 'Office', 'Passport', 'Post office', 'Public transport', 'Recycling', 'Restaurant', 'Retail', 'Salary', 'Shipping', 'Shop', 'Software', 'Stock market', 'Supermarket', 'Supply and demand', 'Tax', 'Technology', 'Telephone', 'Tourism', 'Trade', 'Trade union', 'Train', 'Transport', 'Warehouse', 'Credit', 'Debt', 'Entrepreneur', 'Accounting', 'Renewable energy', 'Fishing', 'Container ship', 'Port', 'Smartphone', 'Television', 'University', 'Agriculture', 'Construction', 'Interest', 'Loan', 'Partnership', 'Public relations', 'Industry', 'Automobile', 'Subway', 'Travel', 'Climate change', 'Electric car', 'Solar power', 'Wind power', 'Coffee', 'Tea', 'Conference', 'Journalism', 'Magazine'];

  // 不適合練習教材的內容，以及 Tatoeba 常見的 Tom/Mary 例句人名
  const BAD = /\b(kill|killed|murder|suicide|dead|die|died|dies|death|sex|sexy|sexual|rape|naked|nude|drunk|drug|drugs|gun|shot|bomb|war|nazi|hitler|god|jesus|allah|hell|damn|shit|fuck\w*|bitch|ass|bastard|idiot|stupid|whore|terroris\w+|virgin|gay|lesbian|trump|tom|tom's|mary|muslim|jew|jews|israel|palestin\w+|slave|slaves|torture|hate|cancer|breast|penis|kiss|kissed|arrest\w*|blood\w*|weapon\w*|corpse|lover|prostitut\w+)\b/i;

  // ---------- 工具 ----------
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const firstVowel = w => /^[aeiou]/i.test(w);
  const tokens = s => (s.toLowerCase().match(/[a-z']+/g) || []);
  function overlap(a, b) { const A = new Set(a), B = new Set(b); let n = 0; A.forEach(x => B.has(x) && n++); return n / Math.max(1, Math.min(A.size, B.size)); }

  const vocab = (() => { const seen = new Set(); return VOCAB.trim().split('\n').map(l => { const [w, p, z] = l.split('|'); return { w, p, zh: z.split(',') }; }).filter(v => !seen.has(v.w + v.p) && seen.add(v.w + v.p)); })();
  const families = FAMILY.trim().split('\n').map(l => l.split('|').map(x => { const [w, p, zh] = x.split(':'); return { w, p, zh }; }));
  const collos = COLLO.trim().split('\n').map(l => {
    const [head, ans, d, zh] = l.split('|');
    const h = head.replace(/\\\\w\+/g, '\\w+').replace('{s}', '(?:s|es|d|ed|ing)?');
    return { ans, d: d.split(',').map(x => x.trim()).filter(x => /^[a-z]+$/.test(x)), zh, label: head.replace('{s}', '').replace(/\\+w\+/, '…') + ' ' + ans, q: '"' + head.replace('{s}', '').replace(/\\+w\+/, '*') + ' ' + ans + '"', re: new RegExp(`^(.*\\b${h} )(${ans})\\b(.*)$`, 'i') };
  }).filter(c => c.d.length >= 3);

  const POSNAME = { n: '名詞', v: '動詞', a: '形容詞', r: '副詞' };
  const POSWHY = {
    n: '空格在句中作主詞、受詞或介系詞的受詞，需填名詞',
    v: '空格前是助動詞、to 或主詞，需填原形動詞',
    a: '空格用來修飾名詞，或放在 be 動詞後說明主詞，需填形容詞',
    r: '空格用來修飾動詞、形容詞或整句，需填副詞'
  };
  const FUNC = '(?:of|is|was|are|were|to|in|for|on|and|or|but|has|have|had|will|can|at|by|from|with|that|than|as|about|if|when|because|between|among)';
  const PRE = {
    n: /\b(the|a|an|my|your|his|her|our|their|its|this|that|no|some|any|much|great|of|for|with|without|in)$/i,
    v: /\b(to|will|can|could|should|must|would|may|might|not|don't|doesn't|didn't|can't|couldn't|won't|i|you|we|they|please|let's)$/i,
    a: /\b(a|an|the|very|is|are|was|were|be|been|more|most|so|too|quite|isn't|wasn't|aren't|look|looks|seems|became|become|it's|he's|she's|i'm|you're|we're|they're)$/i
  };
  const POST = {
    n: new RegExp(`^(?:[,.!?;]| ${FUNC}\\b)`, 'i'),
    v: /^(?:[,.!?;]| [a-z])/i,
    a: /^(?:[,.!?;]| [a-z])/i,
    r: /^(?:[,.!?;]| [a-z])/i
  };

  function build(base, answer, distractors, optionCase) {
    const cap = s => optionCase ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    const opts = shuffle([answer, ...distractors.slice(0, 3)]);
    return { ...base, options: opts.map((o, i) => 'ABCD'[i] + '. ' + cap(o)), answer: opts.indexOf(answer) };
  }

  // 各題型：輸入英文句，回傳「挖空結果」或 null
  const MATCH = {
    grammar(text, rule) {
      if (rule.no && rule.no.test(text)) return null;
      const m = text.match(rule.re);
      if (!m) return null;
      return { prompt: m[1] + BLANK + m[3], ans: m[2].toLowerCase(), d: shuffle(rule.d), cap: m[1].trim() === '', why: rule.why, cat: 'grammar' };
    },
    collo(text, c) {
      const m = text.match(c.re);
      if (!m) return null;
      return { prompt: m[1] + BLANK + m[3], ans: c.ans, d: shuffle(c.d), cap: false, why: `固定搭配 ${c.label}「${c.zh}」，其他選項無法與前後字構成此意思。`, cat: 'grammar' };
    },
    verb(text, v) {
      for (const [b, ing, past] of FORMS) {
        const target = v.kind === 'ing' ? ing : 'to ' + b;
        const m = text.match(new RegExp(`^(.*\\b${esc(v.head)} )(${target})\\b(.*)$`));
        if (!m) continue;
        const d = v.kind === 'ing' ? (v.head === 'forward to' ? [b, past, 'be ' + ing] : [b, 'to ' + b, past]) : [b, ing, past];
        const label = v.head === 'forward to' ? 'look forward to' : v.head;
        return { prompt: m[1] + BLANK + m[3], ans: target, d, cap: false, cat: 'grammar', why: v.kind === 'ing' ? `${label} 後面接動名詞（V-ing）${label === 'look forward to' ? '，因為這裡的 to 是介系詞' : ''}，所以選 ${target}。` : `${label} 後面接不定詞（to＋原形動詞），所以選 ${target}。` };
      }
      return null;
    },
    family(text, fam, item) {
      const m = text.match(new RegExp(`^(.*?)\\b(${esc(item.w)})\\b(.*)$`, 'i'));
      if (!m) return null;
      const before = m[1].trim(), after = m[3];
      if (item.p !== 'r' && !PRE[item.p].test(before)) return null;
      if (!POST[item.p].test(after)) return null;
      if (item.p === 'a' && /\b(a|an|the)$/i.test(before) && (!/^ [a-z]/.test(after) || new RegExp(`^ ${FUNC}\\b`, 'i').test(after))) return null;
    if (item.p === 'r' && /\b(is|are|was|were|be|been|am|'s|'m|'re|seems?|looks?|sounds?|feels?)$/i.test(before) && /^[.,!?]/.test(after)) return null;
      if (/-$/.test(m[1]) || /^-/.test(after)) return null;
      const others = fam.filter(x => x !== item && x.p !== item.p);
      if (others.length < 3) return null;
      return { prompt: m[1] + BLANK + after, ans: item.w, d: shuffle(others.map(x => x.w)), cap: before === '', cat: 'pos', why: `${POSWHY[item.p]}。\n${fam.map(x => `${x.w}${POSNAME[x.p] ? `（${POSNAME[x.p]}）` : ''}${x.zh}`).join('；')}` };
    }
  };

  // ---------- 網路 ----------
  async function getJson(url) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctl.signal });
      if (!res.ok) { const e = new Error('HTTP ' + res.status); e.status = res.status; throw e; }
      return await res.json();
    } finally { clearTimeout(t); }
  }
  async function tatoeba(q, extra) {
    const p = new URLSearchParams({ lang: 'eng', q, sort: 'random', limit: '50', word_count: '6-24', is_unapproved: 'no', 'trans:lang': 'cmn', 'trans:is_direct': 'yes', ...(extra || {}) });
    const j = await getJson(TATOEBA + '?' + p);
    return (j.data || []).filter(s => s.license !== 'PROBLEM' && s.owner && s.translations && s.translations.length && !BAD.test(s.text) && !/["“”]/.test(s.text));
  }

  // ---------- 主流程 ----------
  /** crawl({count, cats, seen:Set<小寫題幹>, toTrad:fn, onProgress:fn, shouldStop:fn}) */
  async function crawl(opt) {
    const count = opt.count || 20;
    const cats = opt.cats && opt.cats.length ? opt.cats : ['vocab', 'grammar', 'pos', 'listening', 'reading'];
    const seen = opt.seen || new Set();
    const zhOf = s => (opt.toTrad ? opt.toTrad(s.translations[0].text) : s.translations[0].text).trim();
    const out = [], usedText = new Set();
    const stat = { requests: 0, failed: 0, scanned: 0, lastError: '' };
    const quota = {}; cats.forEach((c, i) => { quota[c] = Math.floor(count / cats.length) + (i < count % cats.length ? 1 : 0); });
    const have = c => out.filter(q => q.category === c).length;
    const needs = c => cats.includes(c) && have(c) < quota[c];
    const usedRule = new Set();   // 同一規則／單字每次只出一題，避免整批都考同一個點

    const posItems = families.flatMap(f => f.filter(x => POSNAME[x.p] && f.filter(y => y.p !== x.p).length >= 3).map(x => ({ f, x })));
    const rules = [...GRAMMAR.map(r => ({ t: 'grammar', r, key: r.q, q: /^\w+ \w+$/.test(r.q) ? `(${r.q})` : r.q })), ...collos.map(r => ({ t: 'collo', r, key: r.label, q: r.q })), ...VERBPAT.map(r => ({ t: 'verb', r, key: r.head, q: `"${r.head}${r.kind === 'to' ? ' to' : ''}"` }))];
    const byWord = new Map(vocab.map(v => [v.w, v]));
    const bag = { vocab: shuffle(vocab), pos: shuffle(posItems), grammar: shuffle(rules), reading: shuffle(WIKI_TOPICS) };

    function add(s, zh, hit, extra) {
      const prompt = hit.prompt.replace(/\s+/g, ' ').trim();
      if (seen.has(prompt.toLowerCase())) return false;
      usedText.add(s.text);
      out.push(build({
        id: `TT${s.id}_${hit.cat}`, part: 'Part 5', category: hit.cat, prompt, zh, explanation: hit.why,
        gen: true, sourceUrl: `https://tatoeba.org/en/sentences/show/${s.id}`, sourceName: `Tatoeba #${s.id}（${s.owner}）`, license: s.license, ...(extra || {})
      }, hit.ans, hit.d, hit.cap));
      return true;
    }

    // 每個題型各自從一句話嘗試出題，成功回傳 true
    const TRY = {
      grammar(s) {
        for (const it of rules) {
          if (usedRule.has(it.key)) continue;
          const h = MATCH[it.t](s.text, it.r);
          if (h && add(s, s.zh[0], h)) { usedRule.add(it.key); return true; }
        }
        return false;
      },
      pos(s) {
        const words = new Set(tokens(s.text));
        for (const it of posItems) {
          if (!words.has(it.x.w) || usedRule.has(it.x.w)) continue;
          const h = MATCH.family(s.text, it.f, it.x);
          if (h && add(s, s.zh[0], h)) { usedRule.add(it.x.w); return true; }
        }
        return false;
      },
      vocab(s) {
        for (const w of new Set(tokens(s.text))) {
          const v = byWord.get(w);
          if (!v || usedRule.has('v:' + w)) continue;
          const zh = s.zh.find(z => v.zh.some(g => z.includes(g)));   // 譯文沒有對應語意就不用
          if (!zh) continue;
          const m = s.text.match(new RegExp(`^(.*?)\\b(${w})\\b(.*)$`, 'i'));
          if (!m || new RegExp(`\\b${w}\\b`, 'i').test(m[3])) continue;
          const chars = new Set(v.zh.join(''));
          const art = /\b(a|an)\s$/i.test(m[1]);
          const d = shuffle(vocab.filter(o => o.p === v.p && o.w !== w && ![...o.zh.join('')].some(ch => chars.has(ch)) && !o.zh.some(g => zh.includes(g)) && (!art || firstVowel(o.w) === firstVowel(w)))).slice(0, 3);
          if (d.length < 3) continue;
          const why = `${w}（${POSNAME[v.p]}）：${v.zh.join('、')}。其他選項：${d.map(o => `${o.w} ${o.zh[0]}`).join('、')}。`;
          if (add(s, zh, { prompt: m[1] + BLANK + m[3], ans: w, d: d.map(o => o.w), cap: m[1].trim() === '', cat: 'vocab', why }, { hint: zh })) { usedRule.add('v:' + w); return true; }
        }
        return false;
      },
      listening(s, list) {
        const n = tokens(s.text);
        if (n.length < 6 || n.length > 15 || seen.has(s.text.toLowerCase())) return false;
        const zh = s.zh[0];
        // 干擾選項挑中文長度相近、內容有部分重疊但不是同義的句子
        const cand = list.filter(o => o !== s && Math.abs(o.zh[0].length - zh.length) <= 6 && overlap(tokens(o.text), n) <= 0.6 && overlap([...o.zh[0]], [...zh]) <= 0.45)
          .sort((x, y) => overlap([...y.zh[0]], [...zh]) - overlap([...x.zh[0]], [...zh]));
        const d = [];
        for (const o of cand) { if (d.length < 2 && !d.some(x => overlap([...x], [...o.zh[0]]) > 0.6)) d.push(o.zh[0]); }
        if (d.length < 2) return false;
        usedText.add(s.text);
        out.push(build({ id: `TT${s.id}_listening`, part: '聽句辨義', category: 'listening', prompt: s.text, zh, explanation: `原文：${s.text}\n沒聽懂的話，對照原文再播一次。`, gen: true, showOptions: true, sourceUrl: `https://tatoeba.org/en/sentences/show/${s.id}`, sourceName: `Tatoeba #${s.id}（${s.owner}）`, license: s.license }, zh, d, false));
        return true;
      }
    };

    // 一次查多個字詞，抓回的每句話同時嘗試所有還缺題的題型
    async function harvest() {
      const terms = [];
      const want = ['vocab', 'pos', 'grammar'].filter(needs);
      if (!want.length) want.push('vocab');
      for (let i = 0; terms.length < 9 && i < 40; i++) {
        const c = want[i % want.length];
        const x = bag[c].pop();
        if (!x) { bag[c] = shuffle(c === 'vocab' ? vocab : c === 'pos' ? posItems : rules); continue; }
        terms.push(c === 'vocab' ? '=' + x.w : c === 'pos' ? '=' + x.x.w : x.q);
      }
      const list = (await tatoeba(terms.join(' | '))).filter(s => !usedText.has(s.text));
      stat.scanned += list.length;
      list.forEach(s => {
        s.zh = s.translations.map(t => (opt.toTrad ? opt.toTrad(t.text) : t.text).trim());
        s.rank = tokens(s.text).filter(w => byWord.has(w)).length + Math.random();   // 商務字越多越優先
      });
      list.sort((x, y) => y.rank - x.rank);
      for (const s of list) {
        const order = ['grammar', 'pos', 'vocab', 'listening'].filter(needs).sort((x, y) => have(x) / quota[x] - have(y) / quota[y]);
        if (!order.length) break;
        for (const c of order) if (TRY[c](s, list)) break;
      }
    }

    async function readWiki() {
      const topics = bag.reading.splice(-1);
      if (!topics.length) { bag.reading = shuffle(WIKI_TOPICS); return; }
        const p = new URLSearchParams({ action: 'query', prop: 'extracts', explaintext: '1', exintro: '1', redirects: '1', format: 'json', origin: '*', titles: topics[0] });
        const j = await getJson(WIKI + '?' + p);
        const page = Object.values((j.query && j.query.pages) || {})[0];
        if (!page || !page.extract || usedText.has('wiki' + page.pageid) || BAD.test(page.extract)) return;
                const sents = page.extract.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').match(/[^.!?]+[.!?]+/g) || [];
        const use = []; let words = 0;
        for (const s of sents) { const n = s.trim().split(' ').length; if (words + n > 110) break; use.push(s.trim()); words += n; }
        if (use.length < 3 || words < 35) return;
        const tries = [];
        use.forEach((s, i) => {
          collos.forEach(c => { const h = MATCH.collo(s, c); if (h) tries.push({ h, i }); });
          GRAMMAR.forEach(r => { const h = MATCH.grammar(s, r); if (h) tries.push({ h, i }); });
          families.forEach(f => f.forEach(x => { if (!POSNAME[x.p]) return; const h = MATCH.family(s, f, x); if (h) tries.push({ h, i }); }));
        });
        if (!tries.length) return;
        const { h, i } = pick(tries);
        const passage = use.map((s, k) => k === i ? h.prompt : s).join(' ');
        if (seen.has(passage.toLowerCase())) return;
        if (!needs('reading')) return;
        usedText.add('wiki' + page.pageid);
        out.push(build({ id: `SW${page.pageid}_${h.ans.replace(/\W/g, '')}`, part: 'Part 6', category: 'reading', passage: `${page.title}\n\n${passage}`, prompt: 'Choose the best word or phrase to fill in the blank.', zh: '選出最適合填入空格的字詞。（短文來源未提供中譯）', explanation: h.why, gen: true, sourceUrl: `https://simple.wikipedia.org/?curid=${page.pageid}`, sourceName: `Simple English Wikipedia「${page.title}」`, license: 'CC BY-SA 4.0' }, h.ans, h.d, h.cap));
    }

    const maxReq = Math.max(12, Math.ceil(count * 1.2));
    let failRow = 0;
    let round = 0;
    while (out.length < count && round < maxReq && failRow < 3) {
      if (opt.shouldStop && opt.shouldStop()) break;
      round++;
      const jobs = [];
      if (['vocab', 'grammar', 'pos', 'listening'].some(needs)) jobs.push(harvest(), sleep(200).then(harvest));
      if (needs('reading')) jobs.push(readWiki(), sleep(150).then(() => needs('reading') ? readWiki() : null));
      if (!jobs.length) break;
      stat.requests += jobs.length;
      const res = await Promise.allSettled(jobs);
      const bad = res.filter(r => r.status === 'rejected');
      stat.failed += bad.length;
      if (bad.length) { const e = bad[0].reason; stat.lastError = e.name === 'AbortError' ? '連線逾時' : (e.message || '網路錯誤'); await sleep(1500); }
      failRow = bad.length === res.length ? failRow + 1 : 0;
      if (opt.onProgress) opt.onProgress({ done: Math.min(out.length, count), count, ...stat });
      await sleep(GAP_MS);
    }
    return { questions: out, stat };
  }

  // ---------- 純文字題目解析：貼上任何來源的 (A)(B)(C)(D) 題目 ----------
  function parseText(raw) {
    let text = String(raw || '').replace(/\r/g, '').replace(/[Ａ-Ｄ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/（/g, '(').replace(/）/g, ')');
    // 文末集中答案：1. B 2. C / 1-B
    const key = {};
    const keyM = text.match(/(?:^|\n)\s*(?:answer key|answers|解答|答案)\s*[:：]?\s*\n?((?:\s*\d{1,3}\s*[.):\-、]?\s*\(?[A-D]\)?[,，;\s]*){2,})\s*$/i);
    if (keyM) { for (const m of keyM[1].matchAll(/(\d{1,3})\s*[.):\-、]?\s*\(?([A-D])\)?/gi)) key[m[1]] = m[2].toUpperCase(); text = text.slice(0, keyM.index); }
    const blocks = []; let cur = null;
    for (const line of text.split('\n')) {
      const m = line.match(/^\s*(?:Q(?:uestion)?\s*)?(\d{1,3})\s*[.):、]\s*(.+)$/i);
      if (m) { cur = { no: m[1], t: m[2] }; blocks.push(cur); }
      else if (cur) cur.t += '\n' + line;
      else if (line.trim()) { cur = { no: '', t: line }; blocks.push(cur); }
    }
    const questions = [], errors = [];
    for (const b of blocks) {
      const name = b.no ? `第 ${b.no} 題` : '未編號題目';
      const marks = [...b.t.matchAll(/(^|\s)\(?([A-D])[).、]\s*/g)];
      const seq = []; for (const m of marks) if (m[2] === 'ABCD'[seq.length]) seq.push(m);
      if (seq.length < 3) { errors.push(`${name}：找不到 (A)(B)(C) 選項`); continue; }
      const prompt = b.t.slice(0, seq[0].index).trim().replace(/\s*\n\s*/g, ' ').replace(/_{2,}|-{3,}/g, BLANK);
      const last = seq[seq.length - 1], tail = b.t.slice(last.index + last[0].length);
      const cut = tail.search(/(?:^|\n|\s)(?:answer|ans|答案|正解|解答|解析|詳解|翻譯|中譯|explanation)\s*[.:：]/i);
      const opts = seq.map((m, i) => (i < seq.length - 1 ? b.t.slice(m.index + m[0].length, seq[i + 1].index) : (cut >= 0 ? tail.slice(0, cut) : tail)).trim().replace(/\s*\n\s*/g, ' '));
      const meta = cut >= 0 ? tail.slice(cut) : '';
      const am = meta.match(/(?:answer|ans|答案|正解|解答)\s*[.:：]\s*\(?([A-D])\b/i);
      const ans = am ? am[1].toUpperCase() : key[b.no];
      if (!prompt) { errors.push(`${name}：沒有題目文字`); continue; }
      if (!ans || 'ABCD'.indexOf(ans) >= opts.length) { errors.push(`${name}：沒有標示答案（請加一行「答案：B」）`); continue; }
      const grab = re => { const m = meta.match(re); return m ? m[1].trim() : ''; };
      const stop = '(?=\\n\\s*(?:答案|正解|解析|詳解|翻譯|中譯|explanation)\\s*[:：]|$)';
      questions.push({
        part: opts.length === 3 ? 'Part 2' : 'Part 5', category: opts.length === 3 ? 'listening' : guessCat(opts), prompt,
        options: opts.map((o, i) => 'ABCD'[i] + '. ' + o), answer: 'ABCD'.indexOf(ans),
        zh: grab(new RegExp('(?:翻譯|中譯)\\s*[:：]\\s*([\\s\\S]*?)' + stop, 'i')) || undefined,
        explanation: grab(new RegExp('(?:解析|詳解|explanation)\\s*[:：]\\s*([\\s\\S]*?)' + stop, 'i')) || undefined
      });
    }
    return { questions, errors };
  }
  const FUNCWORD = /^(a|an|the|of|in|on|at|by|for|to|with|from|as|than|and|or|but|nor|so|if|unless|although|though|despite|because|because of|during|while|when|since|until|who|whom|whose|which|that|what|is|are|was|were|be|been|has|have|had|will|would|it|its|they|them|their|he|him|his|she|her)$/i;
  function guessCat(opts) {
    if (opts.filter(o => FUNCWORD.test(o)).length >= 2) return 'grammar';
    const o = opts.map(x => x.toLowerCase()), pre = o[0].slice(0, 4);
    if (pre.length === 4 && o.filter(x => x.startsWith(pre)).length >= 3) return o.some(x => /(ly|tion|ness|ment|ity|ive|ful|ous|al)$/.test(x)) ? 'pos' : 'grammar';
    return 'vocab';
  }

  root.WebEngine = { crawl, parseText, _t: { MATCH, GRAMMAR, collos, families, vocab, VERBPAT, build, BAD } };
})(typeof window !== 'undefined' ? window : globalThis);
