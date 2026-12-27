(()=>{
'use strict';
const hi=document.documentElement.lang==='hi',$=id=>document.getElementById(id),cfg=window.AHIRWAR_SUPABASE||{};
const T=hi?{checking:'सुरक्षित लॉगिन जाँचा जा रहा है…',config:'बैकएंड कॉन्फ़िगरेशन उपलब्ध नहीं है।',login:'कृपया लॉगिन करें।',denied:'इस खाते को Admin या Moderator अनुमति नहीं है।',roleError:'भूमिका सत्यापित नहीं हुई।',profiles:'प्रोफाइल',pending:'लंबित समीक्षा',reports:'खुली रिपोर्ट',events:'प्रकाशित कार्यक्रम',directory:'प्रकाशित सूचियाँ',stories:'प्रकाशित कहानियाँ',empty:'कोई रिकॉर्ड नहीं मिला।',approve:'स्वीकृत करें',reject:'अस्वीकृत करें',pause:'रोकें',reopen:'दोबारा समीक्षा',publish:'प्रकाशित करें',unpublish:'अप्रकाशित करें',edit:'संपादित करें',all:'सभी',updated:'स्थिति अपडेट हुई।',noUpdate:'कोई रिकॉर्ड अपडेट नहीं हुआ।',payments:'भुगतान अभी सक्रिय नहीं है। Direct UPI चालू होने पर भी बैंक क्रेडिट की Admin जाँच आवश्यक होगी।',plansNote:'योजनाएँ केवल देखने के लिए हैं; कीमत नहीं बदलेगी।',consent:'प्रकाशन के लिए स्पष्ट दर्ज सहमति आवश्यक है।',draft:'ड्राफ्ट',published:'प्रकाशित',open:'नई',reviewing:'समीक्षा में',resolved:'हल',dismissed:'बंद'}:{checking:'Verifying secure sign-in…',config:'Backend configuration is unavailable.',login:'Please sign in to continue.',denied:'This account does not have Admin or Moderator permission.',roleError:'Your role could not be verified.',profiles:'Profiles',pending:'Pending review',reports:'Open reports',events:'Published events',directory:'Published listings',stories:'Published stories',empty:'No records found.',approve:'Approve',reject:'Reject',pause:'Pause',reopen:'Reopen review',publish:'Publish',unpublish:'Unpublish',edit:'Edit',all:'All',updated:'Status updated.',noUpdate:'No record was updated.',payments:'Payments are not active yet. Direct UPI, when enabled, still requires Admin bank-credit verification.',plansNote:'Plans are read-only here; prices are unchanged.',consent:'Explicit documented consent is required before publication.',draft:'Draft',published:'Published',open:'Open',reviewing:'Reviewing',resolved:'Resolved',dismissed:'Dismissed'};
let db,user,currentRole=null,profiles=[],accountPage=0,accountHasMore=false;
function n(t,c,s){const x=document.createElement(t);if(c)x.className=c;if(s!==undefined)x.textContent=String(s);return x}
function clear(x){x.replaceChildren()}
function toast(s,bad=false){$('toast').textContent=s;$('toast').className=bad?'toast error':'toast';$('toast').hidden=false}
function date(v){if(!v)return '—';const d=new Date(v);return isNaN(d)?'—':d.toLocaleString(hi?'hi-IN':'en-IN')}
function status(v){return T[v]||v||T.draft}
function button(s,fn,sub=false){const b=n('button',sub?'btn subtle':'btn',s);b.type='button';b.onclick=fn;return b}
function empty(x){clear(x);x.append(n('p','empty',T.empty))}
function card(title,detail,state,actions=[]){const c=n('article','record'),h=n('div','record-head'),copy=n('div','record-copy');copy.append(n('h3','',title||'—'),n('p','muted',detail||''));h.append(copy,n('span','status-chip',status(state)));c.append(h);if(actions.length){const a=n('div','record-actions');actions.forEach(b=>a.append(b));c.append(a)}return c}
function lock(s,login=false){$('adminApp').hidden=true;$('locked').hidden=false;$('lockedMessage').textContent=s;$('loginLink').hidden=!login;$('lockedSignIn').hidden=!login;$('logout').hidden=!user}
async function count(table,filter){let q=db.from(table).select('id',{count:'exact',head:true});if(filter)q=filter(q);const {count,error}=await q;return error?'—':count||0}
async function metrics(){const base=[count('member_profiles'),count('member_profiles',q=>q.eq('status','pending')),count('reports',q=>q.in('status',['open','reviewing'])),count('community_events',q=>q.eq('published',true)),count('community_directory',q=>q.eq('published',true)),count('stories',q=>q.eq('published',true).eq('consent_confirmed',true))];const admin=currentRole==='admin'?[count('contact_requests',q=>q.eq('status','pending')),count('memberships',q=>q.eq('status','active')),count('payment_orders')]:[];const a=await Promise.all([...base,...admin]);clear($('metrics'));const labels=[T.profiles,T.pending,T.reports,T.events,T.directory,T.stories,...(currentRole==='admin'?[T.moduleContacts,T.moduleMemberships,T.modulePayments]:[])];labels.forEach((s,i)=>{const x=n('article','metric-card');x.append(n('strong','metric-value',a[i]),n('span','metric-label',s));$('metrics').append(x)})}
async function update(table,id,patch,reload){try{const {data,error}=await db.from(table).update(patch).eq('id',id).select('id').maybeSingle();if(error)throw error;if(!data)throw new Error(T.noUpdate);toast(T.updated);await reload();await metrics()}catch(e){toast(e.message||T.noUpdate,true)}}
async function loadProfiles(){const {data,error}=await db.from('member_profiles').select('id,full_name,age,country,state_region,district,city,education,occupation,status,created_at').order('created_at',{ascending:false}).limit(200);if(error){$('profilesStatus').textContent=error.message;empty($('profilesList'));return}profiles=data||[];renderProfiles()}
function renderProfiles(){const host=$('profilesList'),f=$('profileFilter').value,term=$('profileSearch').value.trim().toLowerCase();clear(host);const rows=profiles.filter(p=>(f==='all'||p.status===f)&&[p.full_name,p.country,p.state_region,p.district,p.city,p.education,p.occupation].filter(Boolean).join(' ').toLowerCase().includes(term));$('profilesStatus').textContent=rows.length+' records';if(!rows.length){empty(host);return}rows.forEach(p=>{const d=[p.age&&p.age+(hi?' वर्ष':' yrs'),p.city,p.district,p.state_region,p.country,p.education,p.occupation,date(p.created_at)].filter(Boolean).join(' · '),a=[];if(p.status!=='published')a.push(button(T.approve,()=>update('member_profiles',p.id,{status:'published'},loadProfiles)));if(p.status!=='rejected')a.push(button(T.reject,()=>update('member_profiles',p.id,{status:'rejected'},loadProfiles),true));if(p.status==='published')a.push(button(T.pause,()=>update('member_profiles',p.id,{status:'paused'},loadProfiles),true));if(p.status==='rejected')a.push(button(T.reopen,()=>update('member_profiles',p.id,{status:'pending'},loadProfiles),true));host.append(card(p.full_name,d,p.status,a))})}
async function loadReports(){const host=$('reportsList'),{data,error}=await db.from('reports').select('id,reason,status,created_at').order('created_at',{ascending:false}).limit(100);clear(host);if(error){$('reportsStatus').textContent=error.message;empty(host);return}const rows=data||[];$('reportsStatus').textContent=rows.length+' reports';if(!rows.length){empty(host);return}rows.forEach(r=>{const c=card(r.reason,[(r.target_type&&r.target_id?('Target: '+r.target_type+' '+r.target_id):r.profile_id?('Profile: '+r.profile_id):''),date(r.created_at)].filter(Boolean).join(' · '),r.status),s=n('select','status-select');['open','reviewing','resolved','dismissed'].forEach(v=>{const o=n('option','',status(v));o.value=v;o.selected=v===r.status;s.append(o)});s.onchange=()=>update('reports',r.id,{status:s.value},loadReports);const a=n('div','record-actions');a.append(s);c.append(a);host.append(c)})}
async function listing(table,hostId,statusId,cols,render){const host=$(hostId),{data,error}=await db.from(table).select(cols).order('created_at',{ascending:false}).limit(100);clear(host);if(error){$(statusId).textContent=error.message;empty(host);return}const rows=data||[];$(statusId).textContent=rows.length+' records';if(!rows.length){empty(host);return}rows.forEach(r=>host.append(render(r)))}
function edit(k,r){$(k+'Id').value=r.id;const fields=k==='event'?{Title:'title',Slug:'slug',Location:'location',Summary:'summary',Language:'language'}:k==='directory'?{Name:'name',Category:'category',Country:'country',Region:'region',City:'city',Website:'website',Description:'description'}:{Title:'title',Slug:'slug',Text:'story',Language:'language'};Object.entries(fields).forEach(([a,b])=>$(k+a).value=r[b]||'');if(k==='event'){$('eventDate').value=r.starts_at?new Date(r.starts_at).toISOString().slice(0,16):'';$('eventPublished').checked=!!r.published}else if(k==='directory')$('directoryPublished').checked=!!r.published;else{$('storyConsent').checked=!!r.consent_confirmed;$('storyPublished').checked=!!r.published&&!!r.consent_confirmed;$('storyPublished').disabled=!r.consent_confirmed}$(k+'FormHeading').textContent=hi?'रिकॉर्ड संपादित करें':'Edit record';$(k+'Cancel').hidden=false;$(k+'Form').scrollIntoView({behavior:'smooth',block:'center'})}
async function loadEvents(){await listing('community_events','eventsList','eventsStatus','id,title,slug,summary,location,starts_at,language,published,created_at',r=>card(r.title,[r.location,date(r.starts_at),r.summary].filter(Boolean).join(' · '),r.published?'published':'draft',[button(T.edit,()=>edit('event',r),true),button(r.published?T.unpublish:T.publish,()=>update('community_events',r.id,{published:!r.published},loadEvents))]))}
async function loadDirectory(){await listing('community_directory','directoryList','directoryStatus','id,name,category,country,region,city,website,description,verified,published,created_at',r=>card(r.name,[r.category,r.city,r.region,r.country,r.verified?'Verified':''].filter(Boolean).join(' · '),r.published?'published':'draft',[button(T.edit,()=>edit('directory',r),true),button(r.published?T.unpublish:T.publish,()=>update('community_directory',r.id,{published:!r.published},loadDirectory))]))}
async function loadStories(){await listing('stories','storiesList','storiesStatus','id,title,slug,story,consent_confirmed,published,language,created_at',r=>card(r.title,[r.language,r.consent_confirmed?'Consent recorded':'Consent missing',date(r.created_at),(r.story||'').slice(0,150)].join(' · '),r.published?'published':'draft',[button(T.edit,()=>edit('story',r),true),button(r.published?T.unpublish:T.publish,()=>{if(!r.consent_confirmed&&!r.published){toast(T.consent,true);return}update('stories',r.id,{published:!r.published},loadStories)})]))}
async function loadPlans(){const {data,error}=await db.from('membership_plans').select('code,name,amount_paise,duration_days,active').order('amount_paise');clear($('plansList'));clear($('overviewPlans'));if(error){$('plansStatus').textContent=error.message;return}const rows=data||[];$('plansStatus').textContent=rows.length+' plans';if(!rows.length){empty($('plansList'));empty($('overviewPlans'));return}rows.forEach(p=>{const detail='₹'+(p.amount_paise/100).toLocaleString('en-IN')+' · '+p.duration_days+' days · '+p.code,actions=[];if(currentRole==='admin'){actions.push(button(T.edit,()=>editPlan(p),true));actions.push(button(p.active?T.deactivate:T.activate,()=>togglePlan(p)));} $('plansList').append(card(p.name,detail,p.active?'published':'paused',actions));if(p.active)$('overviewPlans').append(card(p.name,detail,'published'));})}
function reset(k){$(k+'Form').reset();$(k+'Id').value='';$(k+'FormHeading').textContent=hi?'नया रिकॉर्ड बनाएँ':'Create new item';$(k+'Cancel').hidden=true;if(k==='story')$('storyPublished').disabled=false}
async function save(table,k,p){try{const id=$(k+'Id').value,q=id?db.from(table).update(p).eq('id',id).select('id').maybeSingle():db.from(table).insert(p).select('id').single(),{data,error}=await q;if(error)throw error;if(!data)throw new Error(T.noUpdate);reset(k);toast(hi?'सफलतापूर्वक सेव हुआ।':'Saved successfully.');await ({event:loadEvents,directory:loadDirectory,story:loadStories})[k]();await metrics()}catch(e){toast(e.message||T.noUpdate,true)}}
async function refresh(){toast(hi?'जानकारी रीफ्रेश हो रही है…':'Refreshing…');await Promise.all([metrics(),loadProfiles(),loadReports(),loadEvents(),loadDirectory(),loadStories(),loadPlans(),loadExtraModules()]);toast(hi?'डैशबोर्ड रीफ्रेश हो गया।':'Dashboard refreshed.')}
function view(id){document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==id);document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===id);b.setAttribute('aria-current',b.dataset.view===id?'page':'false')});$('pageTitle').textContent=document.querySelector('[data-view="'+id+'"]').textContent.trim()}

Object.assign(T,hi?{
  moduleContacts:'संपर्क अनुरोध',moduleMemberships:'सदस्यताएँ',modulePayments:'भुगतान रिकॉर्ड',
  moduleLegacy:'पुराने सदस्य रिकॉर्ड',moduleLegacySubs:'पुरानी सदस्यताएँ',moduleStaff:'स्टाफ पहुँच',
  moduleAccounts:'खाता सूची',modulePages:'वेबसाइट पेज',noRecords:'कोई रिकॉर्ड उपलब्ध नहीं।',
  accountUnavailable:'खाता सूची लोड नहीं हुई।',staffUser:'Supabase User UUID',staffRole:'भूमिका',
  addStaff:'स्टाफ भूमिका जोड़ें',saveRole:'भूमिका सेव करें',removeRole:'स्टाफ पहुँच हटाएँ',
  selfRole:'आपका अपना Admin access इस पैनल से नहीं बदलेगा।',planEdit:'योजना संपादित करें',
  planName:'योजना का नाम',planPrice:'कीमत (₹)',planDays:'अवधि (दिन)',planActive:'योजना सक्रिय रखें',
  savePlan:'योजना सेव करें',cancelPlan:'रद्द करें',contactMessage:'संदेश',
  pageDirectory:'वेबसाइट के पेज नीचे दिए गए हैं। इन्हें अलग टैब में खोलकर समीक्षा करें।',
  privateActivity:'सदस्यों की पसंदीदा प्रोफाइल जैसी निजी गतिविधि इस पैनल में नहीं दिखाई जाती।',
  planUpdated:'योजना अपडेट हुई।',staffUpdated:'स्टाफ भूमिका अपडेट हुई।',roleSelf:'अपनी भूमिका बदलना मना है।',failed:'बदलाव सेव नहीं हुआ।',activate:'सक्रिय करें',deactivate:'निष्क्रिय करें'
}:{
  moduleContacts:'Contact requests',moduleMemberships:'Membership ledger',modulePayments:'Payment records',
  moduleLegacy:'Legacy member records',moduleLegacySubs:'Legacy subscriptions',moduleStaff:'Staff access',
  moduleAccounts:'Member accounts',modulePages:'Website pages',noRecords:'No records available.',
  accountUnavailable:'Member account list could not be loaded.',staffUser:'Supabase user UUID',staffRole:'Role',
  addStaff:'Add staff role',saveRole:'Save role',removeRole:'Remove staff access',
  selfRole:'Your own Admin access cannot be changed from this panel.',planEdit:'Edit membership plan',
  planName:'Plan name',planPrice:'Price (₹)',planDays:'Duration (days)',planActive:'Keep plan active',
  savePlan:'Save plan',cancelPlan:'Cancel',contactMessage:'Message',
  pageDirectory:'Website pages are listed below. Open them in a new tab for review.',
  privateActivity:'Private member activity such as favourites is intentionally not displayed here.',
  planUpdated:'Membership plan updated.',staffUpdated:'Staff role updated.',roleSelf:'Changing your own role is not allowed.',failed:'The change could not be saved.',activate:'Activate',deactivate:'Deactivate'
});
const extraPanels={};
function makeExtraPanel(id,title,description){
  const nav=document.querySelector('.nav');
  const b=n('button','nav-link',title);b.type='button';b.dataset.view=id;b.onclick=()=>view(id);nav.append(b);
  const panel=n('section','view');panel.dataset.panel=id;panel.hidden=true;
  const header=n('div','view-head');header.append(n('h2','',title),n('p','',description));panel.append(header);
  const body=n('div','card');const status=n('p','muted','');status.id=id+'Status';
  const list=n('div','record-list');list.id=id+'List';body.append(status,list);panel.append(body);
  $('adminApp').append(panel);extraPanels[id]={panel,body,status,list};return extraPanels[id];
}
function field(label,id,type='text',attrs={}){
  const wrap=n('div','field');wrap.append(n('label','',label));const input=n('input','');input.id=id;input.type=type;
  Object.entries(attrs).forEach(([k,v])=>input.setAttribute(k,String(v)));
  input.setAttribute('aria-label',label);wrap.append(input);return {wrap,input};
}
function formCheck(label,id){
  const wrap=n('label','check'),input=n('input','');input.type='checkbox';input.id=id;wrap.append(input,document.createTextNode(' '+label));return {wrap,input};
}
function addPlanEditor(){
  const host=document.querySelector('[data-panel="plans"]');if(!host||$('planEditor'))return;
  const box=n('div','card');box.id='planEditor';box.hidden=true;box.append(n('h3','',T.planEdit));
  const form=n('form','');form.id='planEditForm';const code=field('Code','planCode');code.input.readOnly=true;form.append(code.wrap);
  const name=field(T.planName,'planName');name.input.maxLength=80;name.input.required=true;form.append(name.wrap);
  const price=field(T.planPrice,'planPrice','number',{min:0,step:1,required:true});form.append(price.wrap);
  const days=field(T.planDays,'planDays','number',{min:1,max:3650,step:1,required:true});form.append(days.wrap);
  const active=formCheck(T.planActive,'planActive');form.append(active.wrap);
  const actions=n('div','form-actions');
  const save=n('button','btn',T.savePlan);save.type='submit';const cancel=n('button','btn subtle',T.cancelPlan);cancel.type='button';cancel.onclick=()=>{form.reset();box.hidden=true;};
  actions.append(save,cancel);form.append(actions);form.onsubmit=savePlan;box.append(form);
  const notice=host.querySelector('.notice');if(notice)host.insertBefore(box,notice);else host.prepend(box);
}
async function togglePlan(p){try{const {data,error}=await db.from('membership_plans').update({active:!p.active}).eq('code',p.code).select('code').maybeSingle();if(error)throw error;if(!data)throw new Error(T.noUpdate);toast(T.planUpdated);await loadPlans();}catch(e){toast(e.message||T.failed,true)}}
function editPlan(p){
  addPlanEditor();$('planCode').value=p.code;$('planName').value=p.name;$('planPrice').value=String(p.amount_paise/100);
  $('planDays').value=String(p.duration_days);$('planActive').checked=!!p.active;$('planEditor').hidden=false;
  $('planEditor').scrollIntoView({behavior:'smooth',block:'center'});
}
async function savePlan(e){
  e.preventDefault();
  if(currentRole!=='admin'){toast(T.denied,true);return;}
  const code=$('planCode').value,price=Number($('planPrice').value),days=Number($('planDays').value);
  if(!code||!Number.isInteger(price)||price<0||!Number.isInteger(days)||days<1){toast(T.failed,true);return;}
  try{
    const {data,error}=await db.from('membership_plans').update({
      name:$('planName').value.trim(),amount_paise:price*100,duration_days:days,active:$('planActive').checked
    }).eq('code',code).select('code').maybeSingle();
    if(error)throw error;if(!data)throw new Error(T.noUpdate);
    $('planEditor').hidden=true;toast(T.planUpdated);await loadPlans();
  }catch(err){toast(err.message||T.failed,true);}
}
function injectExtraModules(){
  const adminOnly=currentRole==='admin';
  makeExtraPanel('contactRequests',T.moduleContacts,hi?'सदस्यों के संपर्क/रुचि अनुरोध। केवल स्थिति बदली जा सकती है।':'All member contact/interest requests. Only status is editable.');
  makeExtraPanel('communityPosts',hi?'सामुदायिक पोस्ट':'Community posts',hi?'सदस्यों की पोस्ट की समीक्षा और प्रकाशन।':'Review, publish or hide member community posts.');
  makeExtraPanel('memberships',T.moduleMemberships,hi?'सदस्यता इतिहास केवल पढ़ने के लिए है; सक्रिय करना सर्वर के नियंत्रण में है।':'Read-only membership history; activation remains server-controlled.');
  makeExtraPanel('paymentOrders',T.modulePayments,hi?'भुगतान रिकॉर्ड केवल पढ़ने के लिए हैं। प्रदाता संदर्भ और गोपनीय कुंजियाँ नहीं दिखाई जातीं।':'Read-only payment ledger. Provider payment references and secrets are never displayed.');
  makeExtraPanel('legacyProfiles',T.moduleLegacy,hi?'पुराने प्रोफाइल रिकॉर्ड सुरक्षित हैं। केवल सत्यापन स्थिति दिखाई जाती है; निजी संपर्क और आय के फ़ील्ड छिपे रहते हैं।':'Older profile records are preserved. Only verification flags are shown; private contact and income fields are omitted.');
  makeExtraPanel('legacySubs',T.moduleLegacySubs,hi?'पुराने सब्सक्रिप्शन रिकॉर्ड केवल पढ़ने के लिए हैं। खरीद टोकन नहीं दिखाए जाते।':'Read-only legacy subscription records. Purchase tokens are not displayed.');
  makeExtraPanel('staffRoles',T.moduleStaff,hi?'स्टाफ भूमिका केवल Admin प्रबंधित कर सकता है। इस पैनल से अपनी भूमिका नहीं बदली जा सकती।':'Admin-only staff role management. Your own role cannot be changed here.');
  makeExtraPanel('memberAccounts',T.moduleAccounts,hi?'पुष्ट खातों की सूची केवल पढ़ने के लिए है। यहाँ खाता हटाने, पासवर्ड रीसेट या प्रतिबंध की सुविधा नहीं है।':'Read-only confirmed account directory. No account deletion, password reset or ban action is provided here.');
  const pages=makeExtraPanel('websitePages',T.modulePages,T.pageDirectory);
  const pageRows=hi?[
    ['मुख्य पृष्ठ','index.html','hi/index.html'],['विवाह परिचय','matrimony.html','hi/matrimony.html'],
    ['प्रोफाइल खोज','search.html','hi/search.html'],['हमारे बारे में','about.html','hi/about.html'],
    ['सामान्य प्रश्न','faq.html','hi/faq.html'],['सदस्यता','membership.html','hi/membership.html'],
    ['सामुदायिक निर्देशिका','directory.html','hi/directory.html'],['सामुदायिक कार्यक्रम','events.html','hi/events.html'],
    ['संपर्क','contact.html','hi/contact.html'],['लेख और मार्गदर्शिकाएँ','blog/index.html','hi/blog/index.html'],
    ['AI एवं डेवलपर एकीकरण','ai-integrations.html','hi/ai-integrations.html'],
    ['गोपनीयता नीति','privacy.html','hi/privacy.html'],['उपयोग की शर्तें','terms.html','hi/terms.html'],
    ['रिफंड एवं रद्दीकरण नीति','refund.html','hi/refund.html'],['साइन इन','auth.html','hi/auth.html'],
    ['सदस्य डैशबोर्ड','dashboard.html','hi/dashboard.html']
  ]:[
    ['Homepage','index.html','hi/index.html'],['Matrimony','matrimony.html','hi/matrimony.html'],
    ['Profile search','search.html','hi/search.html'],['About','about.html','hi/about.html'],
    ['FAQ','faq.html','hi/faq.html'],['Membership','membership.html','hi/membership.html'],
    ['Community directory','directory.html','hi/directory.html'],['Community events','events.html','hi/events.html'],
    ['Contact','contact.html','hi/contact.html'],['Blog','blog/index.html','hi/blog/index.html'],
    ['AI / Developer integrations','ai-integrations.html','hi/ai-integrations.html'],
    ['Privacy policy','privacy.html','hi/privacy.html'],['Terms','terms.html','hi/terms.html'],
    ['Refund & cancellation','refund.html','hi/refund.html'],['Sign in','auth.html','hi/auth.html'],
    ['Member dashboard','dashboard.html','hi/dashboard.html']
  ];
  pageRows.forEach(row=>{
    const title=n('h3','',row[0]),links=n('div','record-actions');
    [[ 'English',row[1] ],['हिन्दी',row[2]]].forEach(([label,path])=>{
      if(!path)return;const a=n('a','btn subtle',label);a.href=(hi?'../':'')+path;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
    });
    const c=n('article','record');c.append(title,links);pages.list.append(c);
  });
  pages.body.append(n('p','muted',T.privateActivity));
  if(!adminOnly){
    ['contactRequests','memberships','paymentOrders','legacyProfiles','legacySubs','staffRoles','memberAccounts'].forEach(id=>{
      const x=extraPanels[id];x.panel.remove();document.querySelector('[data-view="'+id+'"]')?.remove();delete extraPanels[id];
    });
  }
  addPlanEditor();
}
async function loadContactRequests(){
  if(!extraPanels.contactRequests)return;
  const {data,error}=await db.from('contact_requests').select('id,requester_id,profile_id,message,status,created_at').order('created_at',{ascending:false}).limit(100);
  const x=extraPanels.contactRequests;clear(x.list);if(error){x.status.textContent=error.message;empty(x.list);return;}
  const rows=data||[];x.status.textContent=rows.length+(hi?' रिकॉर्ड':' records');if(!rows.length){empty(x.list);return;}
  rows.forEach(r=>{
    const select=n('select','status-select');['pending','accepted','declined','closed'].forEach(v=>{const o=n('option','',status(v));o.value=v;o.selected=v===r.status;select.append(o);});
    select.setAttribute('aria-label',hi?'अनुरोध की स्थिति':'Request status');select.onchange=()=>update('contact_requests',r.id,{status:select.value},loadContactRequests);
    const actions=n('div','record-actions');actions.append(select);
    x.list.append(card((hi?'अनुरोधकर्ता: ':'Requester: ')+r.requester_id,
      (hi?'प्रोफाइल: ':'Profile: ')+r.profile_id+' · '+date(r.created_at)+' · '+(r.message||''),
      r.status,[button(hi?'स्थिति सेव करें':'Save status',()=>update('contact_requests',r.id,{status:select.value},loadContactRequests))]));
  });
}
async function loadMembershipLedger(){
  if(!extraPanels.memberships)return;
  const {data,error}=await db.from('memberships').select('id,user_id,plan_code,starts_at,ends_at,status,created_at').order('created_at',{ascending:false}).limit(100);
  const x=extraPanels.memberships;clear(x.list);if(error){x.status.textContent=error.message;empty(x.list);return;}
  const rows=data||[];x.status.textContent=rows.length+(hi?' रिकॉर्ड':' records');if(!rows.length){empty(x.list);return;}
  rows.forEach(r=>x.list.append(card(r.plan_code+' · '+r.user_id,
    (hi?'आरंभ: ':'Starts: ')+date(r.starts_at)+' · '+(hi?'समाप्ति: ':'Ends: ')+date(r.ends_at)+' · '+date(r.created_at),r.status)));
}
async function reviewManualUpiPayment(r,decision){
  if(currentRole!=='admin'){toast(hi?'केवल Admin बैंक भुगतान सत्यापित कर सकता है।':'Only an Admin can verify bank payments.',true);return;}
  const approve=decision==='approve';
  const promptText=approve
    ?(hi?'क्या आपने बैंक स्टेटमेंट में इस UTR और सही राशि का वास्तविक क्रेडिट जाँच लिया है? पुष्टि के बाद सदस्यता सक्रिय होगी।':'Have you checked the bank statement and confirmed this exact UTR and amount were credited? Confirming will activate the membership.')
    :(hi?'क्या आप इस UPI भुगतान दावे को अस्वीकृत करना चाहते हैं? पहले बैंक रिकॉर्ड जाँचें।':'Reject this UPI payment claim? Check the bank record before rejecting.');
  if(!window.confirm(promptText))return;
  try{
    const {data,error}=await db.functions.invoke('admin-verify-upi-payment',{body:{orderId:r.id,decision,confirmBankCredit:approve}});
    if(error)throw error;
    toast(approve?(hi?'बैंक क्रेडिट सत्यापित; सदस्यता सक्रिय हुई।':'Bank credit verified; membership activated.'):(hi?'भुगतान दावा अस्वीकृत हुआ।':'Payment claim rejected.'));
    await Promise.all([loadPaymentLedger(),loadMembershipLedger(),metrics()]);
  }catch(error){toast(error.message||(hi?'भुगतान समीक्षा विफल हुई।':'Payment review failed.'),true);}
}
async function loadPaymentLedger(){
  if(!extraPanels.paymentOrders)return;
  const {data,error}=await db.from('payment_orders').select('id,user_id,plan_code,provider,provider_order_id,provider_payment_id,amount_paise,currency,status,created_at,paid_at').order('created_at',{ascending:false}).limit(100);
  const x=extraPanels.paymentOrders;clear(x.list);if(error){x.status.textContent=error.message;empty(x.list);return;}
  const rows=data||[];x.status.textContent=rows.length+(hi?' रिकॉर्ड':' records');if(!rows.length){empty(x.list);return;}
  rows.forEach(r=>{
    const detail=[
      (r.amount_paise/100).toLocaleString('en-IN',{style:'currency',currency:r.currency||'INR'}),
      r.provider,
      date(r.created_at),
      r.provider_order_id?(hi?'ऑर्डर संदर्भ: ':'Order reference: ')+r.provider_order_id:'',
      r.provider_payment_id?(hi?'UTR: ':'UTR: ')+r.provider_payment_id:'',
      r.paid_at?date(r.paid_at):''
    ].filter(Boolean).join(' · ');
    const actions=[];
    if(currentRole==='admin'&&r.provider==='upi_manual'&&r.status==='created'&&r.provider_payment_id){
      actions.push(button(hi?'बैंक क्रेडिट जाँचकर सक्रिय करें':'Verify bank credit & activate',()=>reviewManualUpiPayment(r,'approve')));
      actions.push(button(hi?'अस्वीकृत करें':'Reject claim',()=>reviewManualUpiPayment(r,'reject'),true));
    }
    x.list.append(card(r.plan_code+' · '+r.user_id,detail,r.status,actions));
  });
}
async function loadLegacyProfiles(){
  if(!extraPanels.legacyProfiles)return;
  const {data,error}=await db.from('profiles').select('id,name,gender,age,marital_status,city,state,education,occupation,is_verified,is_premium,created_at').order('created_at',{ascending:false}).limit(100);
  const x=extraPanels.legacyProfiles;clear(x.list);if(error){x.status.textContent=error.message;empty(x.list);return;}
  const rows=data||[];x.status.textContent=rows.length+(hi?' रिकॉर्ड':' records');if(!rows.length){empty(x.list);return;}
  rows.forEach(r=>{
    const buttons=[];
    if(currentRole==='admin'){
      buttons.push(button(r.is_verified?'Remove verification':'Mark verified',()=>update('profiles',r.id,{is_verified:!r.is_verified},loadLegacyProfiles)));
      buttons.push(button(r.is_premium?'Remove premium':'Mark premium',()=>update('profiles',r.id,{is_premium:!r.is_premium},loadLegacyProfiles),true));
    }
    x.list.append(card(r.name+' · '+r.id,[r.gender,r.age,r.marital_status,r.city,r.state,r.education,r.occupation].filter(Boolean).join(' · '),
      r.is_verified?'published':'pending',buttons));
  });
}
async function loadLegacySubscriptions(){
  if(!extraPanels.legacySubs)return;
  const {data,error}=await db.from('subscriptions').select('id,user_id,plan_id,is_active,expires_at,created_at').order('created_at',{ascending:false}).limit(100);
  const x=extraPanels.legacySubs;clear(x.list);if(error){x.status.textContent=error.message;empty(x.list);return;}
  const rows=data||[];x.status.textContent=rows.length+(hi?' रिकॉर्ड':' records');if(!rows.length){empty(x.list);return;}
  rows.forEach(r=>x.list.append(card(r.plan_id+' · '+r.user_id,(hi?'समाप्ति: ':'Expires: ')+date(r.expires_at)+' · '+date(r.created_at),r.is_active?'published':'paused')));
}
async function loadStaffRoles(){
  if(!extraPanels.staffRoles)return;
  const x=extraPanels.staffRoles;clear(x.list);
  const {data,error}=await db.from('user_roles').select('user_id,role,created_at').order('created_at',{ascending:true});
  if(error){x.status.textContent=error.message;empty(x.list);return;}
  const rows=data||[];x.status.textContent=rows.length+(hi?' स्टाफ भूमिकाएँ':' staff roles');
  rows.forEach(r=>{
    const detail=n('div','record-actions');
    if(r.user_id===user.id){detail.append(n('span','muted',T.selfRole));}
    else{
      const select=n('select','status-select');['admin','moderator','support'].forEach(v=>{const o=n('option','',v);o.value=v;o.selected=v===r.role;select.append(o);});
      detail.append(select,button(T.saveRole,async()=>{
        try{if(select.value==='admin'&&!window.confirm((hi?'इस खाते को Admin अधिकार देने की पुष्टि करें: ':'Confirm granting Admin privileges to this account: ')+r.user_id))return;const {data,error}=await db.from('user_roles').update({role:select.value}).eq('user_id',r.user_id).select('user_id').maybeSingle();if(error)throw error;if(!data)throw new Error(T.noUpdate);toast(T.staffUpdated);await loadStaffRoles();}
        catch(e){toast(e.message||T.failed,true);}
      }),button(T.removeRole,async()=>{
        if(!window.confirm((hi?'क्या इस व्यक्ति की स्टाफ पहुँच हटानी है? ':'Remove staff access for this user? ')+r.user_id))return;
        try{const {data,error}=await db.from('user_roles').delete().eq('user_id',r.user_id).select('user_id').maybeSingle();if(error)throw error;if(!data)throw new Error(T.noUpdate);toast(T.staffUpdated);await loadStaffRoles();}
        catch(e){toast(e.message||T.failed,true);}
      },true));
    }
    x.list.append(card(r.user_id,date(r.created_at),r.role,[...detail.children]));
  });
}
function addStaffForm(){
  const x=extraPanels.staffRoles;if(!x||$('staffForm'))return;
  const box=n('div','card'),form=n('form','');box.id='staffFormBox';form.id='staffForm';
  const uid=field(T.staffUser,'staffUserId','text',{required:true,pattern:'[0-9a-fA-F-]{36}',maxlength:36,placeholder:'00000000-0000-0000-0000-000000000000'});
  const wrap=n('div','field');wrap.append(n('label','',T.staffRole));const select=n('select','');select.id='staffRole';['admin','moderator','support'].forEach(v=>{const o=n('option','',v);o.value=v;select.append(o);});wrap.append(select);
  const actions=n('div','form-actions'),submit=n('button','btn',T.addStaff);submit.type='submit';actions.append(submit);
  form.append(uid.wrap,wrap,actions);form.onsubmit=async e=>{
    e.preventDefault();const id=$('staffUserId').value.trim();
    if(!/^[0-9a-fA-F-]{36}$/.test(id)){toast(T.failed,true);return;}
    if(id===user.id){toast(T.roleSelf,true);return;}
    if(!window.confirm((hi?'क्या इस खाते को '+$('staffRole').value+' भूमिका देनी है? ':'Confirm granting '+$('staffRole').value+' access to this account: ')+id))return;
    try{const {data,error}=await db.from('user_roles').upsert({user_id:id,role:$('staffRole').value},{onConflict:'user_id'}).select('user_id').maybeSingle();if(error)throw error;if(!data)throw new Error(T.noUpdate);toast(T.staffUpdated);form.reset();await loadStaffRoles();}
    catch(err){toast(err.message||T.failed,true);}
  };
  box.append(form);x.body.insertBefore(box,x.list);
}
async function loadMemberAccounts(reset=true){
  if(!extraPanels.memberAccounts)return;
  const x=extraPanels.memberAccounts;
  if(reset){accountPage=0;accountHasMore=false;clear(x.list);x.status.textContent=hi?'खाते लोड हो रहे हैं…':'Loading account records…';}
  try{
    const nextPage=accountPage+1;
    const {data,error}=await db.functions.invoke('admin-user-directory',{body:{page:nextPage,perPage:100}});
    if(error)throw error;
    const rows=data?.users||[];accountPage=data?.page||nextPage;accountHasMore=!!data?.hasMore;
    if(reset&&!rows.length){x.status.textContent=hi?'कोई खाता नहीं मिला।':'No accounts found.';empty(x.list);return;}
    x.status.textContent=hi?(accountPage+' पेज · '+(x.list.children.length+rows.length)+' खाते'):(accountPage+' page · '+(x.list.children.length+rows.length)+' accounts');
    rows.forEach(r=>x.list.append(card(r.email||r.id,
      (hi?'उपयोगकर्ता ID: ':'User ID: ')+r.id+' · '+(hi?'बनाया गया: ':'Created: ')+date(r.created_at)+' · '+(hi?'अंतिम लॉगिन: ':'Last login: ')+date(r.last_sign_in_at),
      r.banned_until?'paused':r.email_confirmed_at?'published':'pending')));
    if(x.loadMore)x.loadMore.remove();
    if(accountHasMore){const b=button(hi?'अधिक खाते लोड करें':'Load more accounts',()=>loadMemberAccounts(false),true);b.id='accountsLoadMore';x.loadMore=b;x.body.append(b);}
  }catch(e){x.status.textContent=e.message||T.accountUnavailable;if(reset)empty(x.list);}
}
async function loadCommunityPosts(){if(!extraPanels.communityPosts)return;const x=extraPanels.communityPosts;const {data,error}=await db.from('community_posts').select('id,author_id,body,status,created_at').order('created_at',{ascending:false}).limit(200);clear(x.list);if(error){x.status.textContent=error.message;empty(x.list);return;}const rows=data||[];x.status.textContent=rows.length+' '+(hi?'पोस्ट':'posts');if(!rows.length){empty(x.list);return;}rows.forEach(p=>{const actions=[];if(p.status!=='published')actions.push(button(hi?'प्रकाशित करें':'Publish',()=>update('community_posts',p.id,{status:'published'},loadCommunityPosts)));if(p.status!=='hidden')actions.push(button(hi?'छिपाएँ':'Hide',()=>update('community_posts',p.id,{status:'hidden'},loadCommunityPosts),true));x.list.append(card((p.body||'').slice(0,140),((hi?'लेखक: ':'Author: ')+p.author_id+' · '+date(p.created_at)),p.status,actions));});}
async function loadExtraModules(){
  const jobs=[loadContactRequests(),loadMembershipLedger(),loadPaymentLedger(),loadLegacyProfiles(),loadLegacySubscriptions(),loadStaffRoles(),loadMemberAccounts(),loadCommunityPosts()];
  await Promise.allSettled(jobs);
}
async function updatePlanView(){
  if(currentRole!=='admin')return;
}

function bind(){document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));$('refreshBtn').onclick=refresh;$('logout').onclick=async()=>{await db.auth.signOut();location.href='auth.html?mode=login'};$('profileFilter').onchange=renderProfiles;$('profileSearch').oninput=renderProfiles;['event','directory','story'].forEach(k=>$(k+'Cancel').onclick=()=>reset(k));$('storyConsent').onchange=()=>{$('storyPublished').disabled=!$('storyConsent').checked;if(!$('storyConsent').checked)$('storyPublished').checked=false};
$('eventForm').onsubmit=async e=>{e.preventDefault();await save('community_events','event',{title:$('eventTitle').value.trim(),slug:$('eventSlug').value.trim(),location:$('eventLocation').value.trim()||null,starts_at:$('eventDate').value?new Date($('eventDate').value).toISOString():null,summary:$('eventSummary').value.trim(),language:$('eventLanguage').value,published:$('eventPublished').checked})};
$('directoryForm').onsubmit=async e=>{e.preventDefault();await save('community_directory','directory',{name:$('directoryName').value.trim(),category:$('directoryCategory').value.trim(),country:$('directoryCountry').value.trim()||null,region:$('directoryRegion').value.trim()||null,city:$('directoryCity').value.trim()||null,website:$('directoryWebsite').value.trim()||null,description:$('directoryDescription').value.trim()||null,published:$('directoryPublished').checked})};
$('storyForm').onsubmit=async e=>{e.preventDefault();const consent=$('storyConsent').checked;if($('storyPublished').checked&&!consent){toast(T.consent,true);return}await save('stories','story',{title:$('storyTitle').value.trim(),slug:$('storySlug').value.trim(),story:$('storyText').value.trim(),language:$('storyLanguage').value,consent_confirmed:consent,published:consent&&$('storyPublished').checked})}}
async function start(){bind();$('lockedMessage').textContent=T.checking;if(!cfg.url||!cfg.publishableKey||!window.supabase){lock(T.config);return}try{db=window.supabase.createClient(cfg.url,cfg.publishableKey);const {data,error}=await db.auth.getUser();if(error)throw error;user=data.user;if(!user){lock(T.login,true);return}const {data:r,error:re}=await db.from('user_roles').select('role').eq('user_id',user.id).maybeSingle();if(re){lock(T.roleError);return}if(!r||!['admin','moderator'].includes(r.role)){lock(T.denied);return}currentRole=r.role;$('locked').hidden=true;$('adminApp').hidden=false;$('logout').hidden=false;$('loginLink').hidden=true;$('currentUser').textContent=(hi?'खाता: ':'Account: ')+user.email+' · '+(hi?'भूमिका: ':'Role: ')+r.role;$('securityNote').textContent=T.payments;$('plansNote').textContent=T.plansNote;$('plansNoteDetail').textContent=T.payments;injectExtraModules();if(currentRole==='admin')addStaffForm();view('overview');await refresh()}catch(e){lock(e.message||T.roleError,true)}}
start();
})();