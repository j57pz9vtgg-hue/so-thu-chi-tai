// Variables used by Scriptable.
// icon-color: teal; icon-glyph: book-open;

// Sổ Nhà · V2. Native Scriptable edition.
const fm = FileManager.local();
const directory = fm.joinPath(fm.documentsDirectory(), "SoNha-Native");
if(!fm.fileExists(directory))fm.createDirectory(directory, true);
const slot = n => fm.joinPath(directory, "journal." + n + ".json");
const fresh = () => ({format:"so-nha/1", wallets:[{id:"cash",name:"Tiền mặt",kind:"cash",opening:0}], people:["Tôi","Vợ","Chồng","Con"], entries:[], plans:{}, categories:["Ăn uống","Đi lại","Nhà ở","Y tế","Giáo dục","Du lịch","Lương","Quà tặng","Khác"]});
const kinds = {income:"Thu tiền",expense:"Chi tiền",transfer:"Chuyển khoản",lend:"Cho vay",recover:"Thu hồi tiền vay",borrow:"Đi vay",repay:"Trả nợ vay",deposit:"Gửi tiết kiệm",withdraw:"Rút tiết kiệm",purchase:"Chi bằng thẻ",payment:"Trả thẻ",refund:"Hoàn tiền thẻ",proxyOut:"Chi hộ",proxyIn:"Thu hộ"};
const walletNames = {cash:"Tiền mặt",bank:"Ngân hàng",card:"Thẻ tín dụng",saving:"Sổ tiết kiệm"};
const incoming = ["income","recover","borrow","refund","proxyIn"];
const paired = ["transfer","deposit","withdraw","payment"];
const money = n => Math.round(n).toLocaleString("vi-VN")+" ₫";
const today = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const validDate = s => typeof s==="string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const id = () => UUID.string();
function verify(s){
 if(s?.format!=="so-nha/1" || !Array.isArray(s.wallets)||!s.wallets.length||!Array.isArray(s.entries)||!Array.isArray(s.people)||!Array.isArray(s.categories)||!s.plans||typeof s.plans!=="object")throw Error("Tệp không đúng định dạng Sổ Nhà.");
 const ids=new Set();
 for(const w of s.wallets){if(!w.id||ids.has(w.id)||!Object.prototype.hasOwnProperty.call(walletNames,w.kind)||!w.name||!Number.isSafeInteger(w.opening))throw Error("Tài khoản không hợp lệ.");ids.add(w.id)}
 const seen=new Set();
 for(const e of s.entries){if(!e.id||seen.has(e.id)||!ids.has(e.wallet)||!Object.prototype.hasOwnProperty.call(kinds,e.kind)||!validDate(e.date)||!Number.isSafeInteger(e.amount)||e.amount<=0||(e.to&&(!ids.has(e.to)||e.to===e.wallet))||(paired.includes(e.kind)&&!e.to&&e.kind!=="payment"))throw Error("Giao dịch không hợp lệ.");seen.add(e.id)}
 for(const v of [...s.people,...s.categories])if(typeof v!=="string"||!v.trim())throw Error("Tên không hợp lệ.");
 for(const limits of Object.values(s.plans))for(const n of Object.values(limits))if(!Number.isSafeInteger(n)||n<0)throw Error("Ngân sách không hợp lệ.");
 return s;
}
function read(){
 const records=[];let exists=false;
 for(let n=0;n<2;n++)if(fm.fileExists(slot(n))){exists=true;try{const r=JSON.parse(fm.readString(slot(n)));verify(r.s);if(Number.isSafeInteger(r.rev)&&r.rev>0)records.push(r)}catch{}}
 if(records.length)return records.sort((a,b)=>b.rev-a.rev)[0];
 if(exists)throw Error("Không đọc được sổ trên máy. Hãy phục hồi từ bản sao lưu.");
 return {rev:0,s:fresh()};
}
let record=read(), screen="home", wallet="", period=today().slice(0,7);
const db=()=>record.s;
function save(fn){
 if(read().rev!==record.rev)throw Error("Sổ vừa thay đổi. Hãy mở lại ứng dụng.");
 const s=JSON.parse(JSON.stringify(db()));fn(s);verify(s);
 const next={rev:record.rev+1,s};fm.writeString(slot(next.rev%2),JSON.stringify(next));record=next;
}
function change(e,w){
 if(e.to===w)return e.amount;
 if(e.wallet!==w)return 0;
 return (incoming.includes(e.kind)||(e.kind==="payment"&&!e.to)?1:-1)*e.amount;
}
function balance(w,end=today()){return db().entries.reduce((n,e)=>n+(e.date<=end?change(e,w.id):0),w.opening)}
function boundary(y,m,d){return new Date(Date.UTC(y,m,Math.min(d,new Date(Date.UTC(y,m+1,0)).getUTCDate()))).toISOString().slice(0,10)}
function inPeriod(e,w){
 if(period.length===4||w?.kind!=="card")return e.date.startsWith(period);
 const [y,m]=period.split("-").map(Number),day=w.close||1;
 return e.date>=boundary(y,m-2,day)&&e.date<boundary(y,m-1,day);
}
async function pick(title,labels){
 const a=new Alert();a.title=title;for(const l of labels)a.addAction(l);a.addCancelAction("Hủy");return await a.presentSheet();
}
async function fields(title,values){
 const a=new Alert();a.title=title;for(const [name,value] of values)a.addTextField(name,String(value??""));a.addAction("Tiếp tục");a.addCancelAction("Hủy");
 if(await a.presentAlert()<0)return null;return values.map((_,i)=>a.textFieldValue(i).trim());
}
async function info(title,message){const a=new Alert();a.title=title;a.message=message;a.addAction("Đóng");await a.presentAlert()}
function amount(raw,zero=false){const s=raw.replace(/[.\s]/g,"");if(!/^-?\d+$/.test(s)||!Number.isSafeInteger(+s)||(!zero&&+s<=0))throw Error("Kiểm tra lại số tiền VND.");return +s}
async function chooseWallet(title,list){const i=await pick(title,list.map(w=>w.name));return list[i]}
const liquid=w=>["bank","cash"].includes(w.kind);
async function entry(old){
 if(old){
  const action=await pick("Sửa giao dịch",["Sửa ngày, nội dung và số tiền","Đổi loại hoặc phân loại lại","Xóa giao dịch"]);
  if(action<0)return;
  if(action===2){if(await pick("Xóa giao dịch "+money(old.amount)+"?",["Xóa"])===0)save(s=>{s.entries=s.entries.filter(e=>e.id!==old.id)});return}
  if(action===0){const input=await fields(kinds[old.kind],[["Số tiền",old.amount],["Ngày",old.date],["Nội dung",old.note]]);
   if(!input)return;if(!validDate(input[1]))throw Error("Ngày không hợp lệ.");
   save(s=>Object.assign(s.entries.find(e=>e.id===old.id),{amount:amount(input[0]),date:input[1],note:input[2]}));return}
 }
 const groups=[["income"],["expense","proxyOut","proxyIn"],["transfer"],["lend","recover","borrow","repay"],["deposit","withdraw"],["purchase","payment","refund"]];
 const g=await pick("Loại giao dịch",["Thu tiền","Chi tiền / khoản hộ","Chuyển khoản","Vay và cho vay","Tiết kiệm","Thẻ tín dụng"]);if(g<0)return;
 const options=groups[g],k=options.length===1?options[0]:options[await pick("Chọn nghiệp vụ",options.map(k=>kinds[k]))];if(!k)return;
 const ws=db().wallets;
 let from,to;
 if(k==="payment"){
  const card=await chooseWallet("Thẻ được thanh toán",ws.filter(w=>w.kind==="card"));if(!card)return;
  const banks=ws.filter(liquid),i=await pick("Nguồn trả thẻ",["Chưa liên kết tài khoản",...banks.map(w=>w.name)]);if(i<0)return;
  from=i?banks[i-1]:card;to=i?card:null;
 }else{
  const source=ws.filter(w=>k==="purchase"||k==="refund"?w.kind==="card":k==="withdraw"?w.kind==="saving":k==="lend"?liquid(w)||w.kind==="card":liquid(w));
  source.sort((a,b)=>Number(b.id===(old?.wallet||wallet))-Number(a.id===(old?.wallet||wallet)));
  from=await chooseWallet("Tài khoản ghi nhận",source);if(!from)return;
  if(paired.includes(k)){to=await chooseWallet("Tài khoản nhận",ws.filter(w=>w.id!==from.id&&(k==="deposit"?w.kind==="saving":liquid(w))));if(!to)return}
 }
 const values=await fields(kinds[k],[["Số tiền (₫)",old?.amount],["Ngày (YYYY-MM-DD)",old?.date||today()],["Nội dung",old?.note]]);if(!values)return;
 const [raw,date,note]=values;if(!validDate(date))throw Error("Ngày không hợp lệ.");
 let category=old?.category||"Khác",person=old?.person||"";
 if(["income","expense","purchase"].includes(k)){const i=await pick("Danh mục",db().categories);if(i<0)return;category=db().categories[i]}
 const labels=["Chưa xác định",...db().people,"Thêm người…"],p=await pick("Người liên quan",labels);if(p<0)return;
 if(p===labels.length-1){const v=await fields("Thêm người",[["Họ tên",""]]);if(!v||!v[0])return;person=v[0]}else person=p?labels[p]:"";
 if(["lend","recover","borrow","repay","proxyOut","proxyIn"].includes(k)&&!person)throw Error("Chọn người liên quan cho khoản này.");
 const e={...old,id:old?.id||id(),kind:k,wallet:from.id,to:to?.id||"",amount:amount(raw),note,date,category,person};
 save(s=>{if(person&&!s.people.includes(person))s.people.push(person);if(old)s.entries[s.entries.findIndex(x=>x.id===old.id)]=e;else s.entries.push(e)});
}
async function walletForm(old){
 const type=old?.kind||Object.keys(walletNames)[await pick("Loại tài khoản",Object.values(walletNames))];if(!type)return;
 const form=[["Tên",old?.name],["Số dư ban đầu (dư nợ nhập số dương)",type==="card"?-(old?.opening||0):old?.opening||0]];
 if(type==="card")form.push(["Ngày chốt",old?.close||15],["Ngày đến hạn",old?.due||10]);
 const v=await fields(walletNames[type],form);if(!v)return;
 if(!v[0])throw Error("Nhập tên tài khoản.");
 const w={...old,id:old?.id||id(),kind:type,name:v[0],opening:amount(v[1]||"0",true)*(type==="card"?-1:1)};
 if(type==="card"){w.close=Number(v[2]);w.due=Number(v[3]);if(![w.close,w.due].every(n=>Number.isInteger(n)&&n>=1&&n<=31))throw Error("Ngày phải từ 1 đến 31.")}
 save(s=>{if(old)s.wallets[s.wallets.findIndex(x=>x.id===old.id)]=w;else s.wallets.push(w)});
}
function csvRows(text){
 const clean=text.replace(/^\uFEFF/,""),first=clean.split(/\r?\n/,1)[0];
 const sep=first.includes(";")?";":",",rows=[];let cells=[],value="",quoted=false;
 for(let i=0;i<clean.length;i++){const ch=clean[i];
  if(ch==='"'){if(quoted&&clean[i+1]==='"'){value+='"';i++}else quoted=!quoted}
  else if(!quoted&&ch===sep){cells.push(value.trim());value=""}
  else if(!quoted&&ch==="\n"){cells.push(value.trim());rows.push(cells);cells=[];value=""}
  else value+=ch;
 }
 if(quoted)throw Error("CSV có dấu ngoặc kép chưa đóng.");
 if(value||cells.length){cells.push(value.trim());rows.push(cells)}
 return rows;
}
function statement(text,w){
 const rows=csvRows(text),head=(rows.shift()||[]).map(c=>c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d"));
 const col=(...names)=>head.findIndex(h=>names.includes(h));
 const day=col("date","ngay","ngay giao dich"),memo=col("description","noi dung","dien giai"),debit=col("debit","no","ghi no"),credit=col("credit","co","ghi co"),net=col("amount","so tien");
 if(day<0||Math.max(debit,credit,net)<0)throw Error("CSV cần cột ngày và cột Nợ/Có hoặc Số tiền.");
 const part=s=>{if(!s)return 0;const raw=s.replace(/[₫đ\s]/gi,"");if(!/^[+-]?(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(raw))throw Error("Số tiền CSV không hợp lệ: "+s);return Number(raw.replace(/[.,]/g,""))};
 const seen=new Map(),entries=[];let skipped=0;
 for(const r of rows){if(!r.some(Boolean))continue;
  const date=(r[day]||"").replace(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,(_,d,m,y)=>y+"-"+m.padStart(2,"0")+"-"+d.padStart(2,"0"));
  const d=part(r[debit]),c=part(r[credit]),n=d?-Math.abs(d):c?Math.abs(c):part(r[net]);
  if(!validDate(date)||!Number.isSafeInteger(n)||!n||(d&&c)){skipped++;continue}
  const note=r[memo]||"",base=JSON.stringify([w.id,date,n,note]),count=(seen.get(base)||0)+1;seen.set(base,count);
  entries.push({id:id(),sourceKey:base+"/"+count,wallet:w.id,to:"",date,note,amount:Math.abs(n),category:"Khác",person:"",
   kind:w.kind==="card"?(n<0?"purchase":"payment"):(n<0?"expense":"income")});
 }
 return {entries,skipped};
}
async function importCSV(w){
 const files=await DocumentPicker.open(["public.comma-separated-values-text","public.plain-text"]);if(!files?.length)return;
 const known=new Set(db().entries.map(e=>e.sourceKey)),pending=[];let duplicate=0,skipped=0;
 for(const file of files){const parsed=statement(fm.readString(file),w);skipped+=parsed.skipped;
  for(const e of parsed.entries){if(known.has(e.sourceKey)){duplicate++;continue}known.add(e.sourceKey);pending.push(e)}
 }
 const msg=pending.length+" dòng mới · "+duplicate+" trùng · "+skipped+" thiếu thông tin";
 if(!pending.length)return info("Kết quả nhập",msg);
 if(await pick(msg,["Lưu vào "+w.name])===0)save(s=>s.entries.push(...pending));
}

const table=new UITable();table.showSeparators=true;
function row(title,sub,action,header=false){
 const r=new UITableRow();r.isHeader=header;r.height=sub?66:48;
 const c=r.addText(title,sub||undefined);c.titleFont=header?Font.boldSystemFont(21):Font.mediumSystemFont(16);c.subtitleColor=Color.dynamic(new Color("#4e6862"),new Color("#b2d3c9"));
 if(action){r.dismissOnSelect=false;r.onSelect=async()=>{try{await action()}catch(err){await info("Sổ Nhà",String(err.message||err))}render();table.reload()}}table.addRow(r);
}
async function setPeriod(){const v=await fields("Xem theo tháng hoặc năm",[["YYYY-MM hoặc YYYY",period]]);if(!v)return;if(!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(v[0]))throw Error("Nhập năm hoặc tháng hợp lệ.");period=v[0]}
function dashboard(){
 const entries=db().entries.filter(e=>inPeriod(e)),spent=entries.filter(e=>["expense","purchase"].includes(e.kind)),sum=es=>es.reduce((n,e)=>n+e.amount,0);
 row("Tiền khả dụng",money(db().wallets.filter(liquid).reduce((n,w)=>n+balance(w),0))+" · đến "+today());
 row("Thu nhập   "+money(sum(entries.filter(e=>e.kind==="income"))),"Chi gia đình   "+money(sum(spent)));
 row("Tiền gửi tiết kiệm",money(db().wallets.filter(w=>w.kind==="saving").reduce((n,w)=>n+balance(w),0)));
 for(const [label,plus,minus] of [["Cho vay","lend","recover"],["Đi vay","borrow","repay"]]){
  const end=db().entries.filter(e=>e.date<=today());row(label+"   "+money(sum(end.filter(e=>e.kind===plus))-sum(end.filter(e=>e.kind===minus))),"Trong kỳ "+money(sum(entries.filter(e=>e.kind===plus)))+" · hoàn trả "+money(sum(entries.filter(e=>e.kind===minus))));
 }
 row("Chi theo người","Chạm để xem phân bổ trong kỳ",async()=>{const totals=new Map();for(const e of spent)totals.set(e.person||"Chưa xác định",(totals.get(e.person||"Chưa xác định")||0)+e.amount);await info("Chi theo người",[...totals].map(([n,v])=>n+" · "+money(v)).join("\n")||"Chưa có khoản chi.")});
}
function render(){
 table.removeAllRows();row("Sổ Nhà   /   V2","Sổ gia đình ngoại tuyến",null,true);
 for(const [key,title] of [["home","Tổng quan"],["wallets","Ví và sổ"],["plan","Kế hoạch"],["settings","Quản lý dữ liệu"]]){
  if(key!==screen)row(title,null,()=>{screen=key});
 }
 if(screen!=="settings")row("Kỳ đang xem   "+period,"Chạm để đổi tháng hoặc xem cả năm",setPeriod);
 if(screen==="home"){dashboard();row("＋ Ghi giao dịch",null,()=>entry());}
 if(screen==="wallets"){row("＋ Tạo tài khoản hoặc sổ",null,()=>walletForm());for(const w of db().wallets)row(w.name,money(balance(w)*(w.kind==="card"?-1:1))+" · "+walletNames[w.kind],()=>{wallet=w.id;screen="ledger"})}
 if(screen==="ledger"){
  const w=db().wallets.find(x=>x.id===wallet);row(w.name,"Chạm để sửa thiết lập",()=>walletForm(w),true);
  row("＋ Ghi giao dịch",null,()=>entry());
  if(["card","bank"].includes(w.kind))row("Nhập sao kê CSV","Chọn tệp và kiểm tra số dòng trước khi lưu",()=>importCSV(w));
  const rows=db().entries.filter(e=>(e.wallet===wallet||e.to===wallet)&&inPeriod(e,w)).sort((a,b)=>b.date.localeCompare(a.date));
  for(const e of rows)row(kinds[e.kind]+(e.kind==="payment"&&!e.to?" · chưa liên kết tài khoản":"")+"   "+money(change(e,wallet)),[e.date,e.note,e.person].filter(Boolean).join(" · "),()=>entry(e));
  if(!rows.length)row("Chưa có giao dịch trong kỳ");
 }
 if(screen==="plan"){
  if(period.length!==7){row("Chọn một tháng để lập ngân sách",null,setPeriod);return}
  for(const category of db().categories){
   const used=db().entries.filter(e=>inPeriod(e)&&["expense","purchase"].includes(e.kind)&&e.category===category).reduce((n,e)=>n+e.amount,0),limit=db().plans[period]?.[category]||0;
   row(category,limit?"Đã chi "+money(used)+" · "+(used>limit?"Vượt ":"Còn ")+money(Math.abs(limit-used)):"Đã chi "+money(used)+" · đặt hạn mức",async()=>{const v=await fields(category,[["Ngân sách tháng "+period,limit]]);if(v)save(s=>{(s.plans[period]||={})[category]=amount(v[0],true)})});
  }
 }
 if(screen==="settings"){
  for(const [key,label] of [["people","Người liên quan"],["categories","Danh mục"]])row(label,db()[key].join(" · "),async()=>{const v=await fields("Thêm "+label.toLowerCase(),[["Tên",""]]);if(v&&v[0])save(s=>{if(!s[key].includes(v[0]))s[key].push(v[0])})});
  row("Xuất bản sao lưu JSON",null,async()=>{const path=fm.joinPath(fm.temporaryDirectory(),"SoNha-"+id()+".json");fm.writeString(path,JSON.stringify(db()));try{await DocumentPicker.export(path)}finally{fm.remove(path)}});
  row("Khôi phục bản sao Sổ Nhà",null,async()=>{const paths=await DocumentPicker.open(["public.json"]);if(!paths?.length)return;const copy=verify(JSON.parse(fm.readString(paths[0])));if(await pick("Thay sổ hiện tại bằng bản sao có "+copy.entries.length+" giao dịch?",["Khôi phục"])===0)save(s=>Object.assign(s,copy))});
 }
}
render();await table.present(false);Script.complete();
