'use strict';
const recipes=window.RECIPES, $=id=>document.getElementById(id), key='kuchnJA-v1';
const cats=['Śniadania','Kanapki i pasty','Dania główne','Naleśniki i placki','Przekąski','Pieczywo','Ciasta i desery','Domowe wędliny','Wigilia','Wielkanoc','Sałatki','Dania z PRL-u','Sosy i dodatki','Zupy','Pierogi i kluski','Air Fryer'];
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
const blank=()=>({fav:[],shopping:[],notes:{},checks:{},steps:{},shoppingVersion:2});
let db=blank();
try{let stored=JSON.parse(localStorage.getItem(key));if(stored)db=migrateShopping(stored)}catch{}
let view='home',category='',active=null,cook=false,step=0,toastTimer,detailNoticeTimer,installPrompt;
const pendingIngredients=new Map();
const save=()=>{try{localStorage.setItem(key,JSON.stringify(db))}catch{toast('Nie udało się zapisać danych w przeglądarce.')}};
function toast(s){$('toast').textContent=s;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2300)}
function nav(v,cat=''){const goCats=v==='categories';view=goCats?'home':v;category=cat;$('query').value='';render();if(goCats){$('categoryHeading').scrollIntoView({behavior:'smooth',block:'start'})}else{window.scrollTo({top:0,behavior:'auto'})}}
const mealGroups={
 breakfast:['jajecznica','pajda-roksi','pasta','placki-bananowe','nalesniki-waniliowe','wykwintne-nalesniki','bulki-preclowe','szynka-wedzenie','schab-wedzenie','oponki','boczek-plat-wedzenie','boczek-rolowany-wedzenie','indyk-szynkowar','karkowka-sloik','kielbasa-biala','pasztet-wielkanoc','schab-dojrzewajacy','wigilia-sledzik-cebulka','smalec-fasola','smalec-wiejski','prl-awanturka','prl-jajka-majonez','prl-salatka-jarzynowa'],
 lunch:['kaszanka','brukselka','krewetki','qurrito','placki-chips','mini-placuszki','sajgonki','chlebek-rwany','poledwiczka-wedzenie','kielbasa-biala','kiszka-ziemniaczana','karkowka-wedzenie','wigilia-barszcz-czerwony','wigilia-grzybowa','wigilia-lazanki','wigilia-karp','wegeburger-bulgur','prl-fasolka-bretonsku','prl-flaczki-skora-kurczaka','wigilia-makaron-mak','salatka-ziemniaczana','prl-kotlety-jajeczne','prl-rosol-staropolski','prl-schabowe-mortadela','prl-swierzonka','fasolka-chorizo','golabki-pomidorowe','gulasz-wegierski','gulasz-wieprzowy','kotlet-mielony-niespodzianka','sos-pieczarkowy','kwasnica-goralska','lesny-bigos','flaki-boczniak-rosol','krem-cukinia-rosol','fasolowa-rosol','flaczki-gaski-rosol','pomidorowa-kurkuma-rosol','parowkowa-rosol','pierogi-kapusta-grzyby','pierogi-kaszanka','pierogi-ruskie','placki-ziemniaczane-klasyczne','porka-okrasa','kluski-slaskie-domowe','szare-kopytka','zalewajka-bogata','zupa-cebulowa-pulpeciki','zupa-gulaszowa','zupa-serowa-pulpeciki','zurek-wielkanocny','corn-dog-air-fryer','pieczony-losos-air-fryer'],
 evening:['swojska-pajda','pasta','pajda-roksi','roladki','mini-placuszki','sajgonki','wykwintne-nalesniki','qurrito','chlebek-rwany','bulki-preclowe','salceson-domowy','slonina-wedzenie','schab-wedzenie','szynka-wedzenie','poledwiczka-wedzenie','boczek-plat-wedzenie','boczek-rolowany-wedzenie','kielbasa-cienka-dziczyzna','schab-dojrzewajacy','indyk-szynkowar','karkowka-sloik','karkowka-wedzenie','kielbasa-biala','pasztet-wielkanoc','kiszka-ziemniaczana','wigilia-sledzie-czosnkowe','wigilia-sledzik-cebulka','wigilia-tatar-sledz','wigilia-lazanki','wigilia-karp','salatka-ziemniaczana','smalec-fasola','smalec-wiejski','tatar-wolowy-kromka','wegeburger-bulgur','zapiekanki-bagietka','prl-awanturka','prl-zimne-nozki','prl-hotdog-pieczarki','prl-jajka-majonez','wigilia-makaron-mak','prl-salatka-jarzynowa','prl-kotlety-jajeczne','prl-schabowe-mortadela','prl-swierzonka','fasolka-chorizo','frytki-seler','golabki-pomidorowe','gulasz-wegierski','gulasz-wieprzowy','kotlet-mielony-niespodzianka','kwasnica-goralska','lesny-bigos','flaki-boczniak-rosol','krem-cukinia-rosol','fasolowa-rosol','flaczki-gaski-rosol','pomidorowa-kurkuma-rosol','parowkowa-rosol','pierogi-kapusta-grzyby','pierogi-kaszanka','pierogi-ruskie','placki-ziemniaczane-klasyczne','porka-okrasa','kluski-slaskie-domowe','szare-kopytka','zalewajka-bogata','zupa-cebulowa-pulpeciki','zupa-gulaszowa','zupa-serowa-pulpeciki','zurek-wielkanocny','corn-dog-air-fryer','pieczony-losos-air-fryer'],
 snack:['roladki','pasta','sajgonki','placki-bananowe','nalesniki-waniliowe','babeczki-pomidorowe','kinder-ciasto','makowiec-gwiazda','oponki','bulki-preclowe','wigilia-kompot','wigilia-tatar-sledz','indyk-szynkowar','prl-blok-czekoladowy','prl-hotdog-pieczarki','zapiekanki-bagietka','prl-jajka-majonez','prl-kogel-mogel','prl-krem-sultanski','prl-salatka-jarzynowa','frytki-seler','placki-ziemniaczane-klasyczne','corn-dog-air-fryer']};
const seasonGroups={
 winter:['jajecznica','pajda-roksi','kaszanka','brukselka','swojska-pajda','placki-chips','nalesniki-waniliowe','sajgonki','qurrito','babeczki-pomidorowe','makowiec-gwiazda','oponki','chlebek-rwany','bulki-preclowe','salceson-domowy','slonina-wedzenie','schab-wedzenie','szynka-wedzenie','poledwiczka-wedzenie','kinder-ciasto','boczek-plat-wedzenie','boczek-rolowany-wedzenie','kielbasa-cienka-dziczyzna','schab-dojrzewajacy','indyk-szynkowar','karkowka-sloik','karkowka-wedzenie','kielbasa-biala','wigilia-barszcz-czerwony','wigilia-grzybowa','wigilia-karp','wigilia-kompot','wigilia-lazanki','wigilia-sledzie-czosnkowe','wigilia-sledzik-cebulka','wigilia-tatar-sledz','kiszka-ziemniaczana','smalec-fasola','smalec-wiejski','tatar-wolowy-kromka','wegeburger-bulgur','zapiekanki-bagietka','prl-awanturka','prl-blok-czekoladowy','prl-fasolka-bretonsku','prl-flaczki-skora-kurczaka','prl-zimne-nozki','prl-hotdog-pieczarki','prl-jajka-majonez','wigilia-makaron-mak','prl-salatka-jarzynowa','prl-kogel-mogel','prl-kotlety-jajeczne','prl-krem-sultanski','prl-rosol-staropolski','prl-schabowe-mortadela','prl-swierzonka','fasolka-chorizo','frytki-seler','golabki-pomidorowe','sos-pieczarkowy','gulasz-wegierski','gulasz-wieprzowy','kotlet-mielony-niespodzianka','kwasnica-goralska','lesny-bigos','flaki-boczniak-rosol','krem-cukinia-rosol','fasolowa-rosol','flaczki-gaski-rosol','pomidorowa-kurkuma-rosol','parowkowa-rosol','pierogi-kapusta-grzyby','pierogi-kaszanka','pierogi-ruskie','placki-ziemniaczane-klasyczne','porka-okrasa','kluski-slaskie-domowe','szare-kopytka','zalewajka-bogata','zupa-cebulowa-pulpeciki','zupa-gulaszowa','zupa-serowa-pulpeciki','corn-dog-air-fryer','pieczony-losos-air-fryer'],
 spring:['pajda-roksi','pasta','wykwintne-nalesniki','roladki','mini-placuszki','krewetki','bulki-preclowe','chlebek-rwany','kinder-ciasto','szynka-wedzenie','babeczki-pomidorowe','oponki','makowiec-gwiazda','poledwiczka-wedzenie','schab-wedzenie','boczek-plat-wedzenie','boczek-rolowany-wedzenie','kielbasa-cienka-dziczyzna','schab-dojrzewajacy','indyk-szynkowar','karkowka-sloik','karkowka-wedzenie','kielbasa-biala','pasztet-wielkanoc','kiszka-ziemniaczana','salatka-ziemniaczana','smalec-fasola','smalec-wiejski','tatar-wolowy-kromka','wegeburger-bulgur','zapiekanki-bagietka','prl-awanturka','prl-blok-czekoladowy','prl-fasolka-bretonsku','prl-flaczki-skora-kurczaka','prl-zimne-nozki','prl-hotdog-pieczarki','prl-jajka-majonez','prl-salatka-jarzynowa','prl-kogel-mogel','prl-kotlety-jajeczne','prl-krem-sultanski','prl-rosol-staropolski','prl-schabowe-mortadela','fasolka-chorizo','frytki-seler','golabki-pomidorowe','sos-pieczarkowy','gulasz-wegierski','gulasz-wieprzowy','kotlet-mielony-niespodzianka','kwasnica-goralska','lesny-bigos','flaki-boczniak-rosol','krem-cukinia-rosol','fasolowa-rosol','flaczki-gaski-rosol','pomidorowa-kurkuma-rosol','parowkowa-rosol','pierogi-kapusta-grzyby','pierogi-kaszanka','pierogi-ruskie','placki-ziemniaczane-klasyczne','porka-okrasa','kluski-slaskie-domowe','szare-kopytka','zalewajka-bogata','zupa-cebulowa-pulpeciki','zupa-gulaszowa','zupa-serowa-pulpeciki','zurek-wielkanocny','corn-dog-air-fryer','pieczony-losos-air-fryer'],
 summer:['pasta','placki-bananowe','nalesniki-waniliowe','krewetki','roladki','qurrito','mini-placuszki','bulki-preclowe','chlebek-rwany','kinder-ciasto','szynka-wedzenie','oponki','babeczki-pomidorowe','poledwiczka-wedzenie','indyk-szynkowar','kielbasa-biala','schab-dojrzewajacy','salatka-ziemniaczana','smalec-fasola','smalec-wiejski','tatar-wolowy-kromka','wegeburger-bulgur','zapiekanki-bagietka','prl-awanturka','prl-blok-czekoladowy','prl-zimne-nozki','prl-hotdog-pieczarki','prl-jajka-majonez','prl-salatka-jarzynowa','prl-kogel-mogel','prl-kotlety-jajeczne','prl-krem-sultanski','prl-rosol-staropolski','prl-schabowe-mortadela','frytki-seler','golabki-pomidorowe','sos-pieczarkowy','gulasz-wegierski','kotlet-mielony-niespodzianka','krem-cukinia-rosol','fasolowa-rosol','pomidorowa-kurkuma-rosol','parowkowa-rosol','pierogi-ruskie','pierogi-kaszanka','placki-ziemniaczane-klasyczne','porka-okrasa','kluski-slaskie-domowe','szare-kopytka','corn-dog-air-fryer','pieczony-losos-air-fryer'],
 autumn:['jajecznica','kaszanka','brukselka','swojska-pajda','placki-chips','placki-bananowe','sajgonki','qurrito','babeczki-pomidorowe','oponki','chlebek-rwany','bulki-preclowe','salceson-domowy','slonina-wedzenie','schab-wedzenie','szynka-wedzenie','poledwiczka-wedzenie','kinder-ciasto','makowiec-gwiazda','boczek-plat-wedzenie','boczek-rolowany-wedzenie','kielbasa-cienka-dziczyzna','schab-dojrzewajacy','indyk-szynkowar','karkowka-sloik','karkowka-wedzenie','kielbasa-biala','kiszka-ziemniaczana','salatka-ziemniaczana','smalec-fasola','smalec-wiejski','tatar-wolowy-kromka','wegeburger-bulgur','zapiekanki-bagietka','prl-awanturka','prl-blok-czekoladowy','prl-fasolka-bretonsku','prl-flaczki-skora-kurczaka','prl-zimne-nozki','prl-hotdog-pieczarki','prl-jajka-majonez','prl-salatka-jarzynowa','prl-kogel-mogel','prl-kotlety-jajeczne','prl-krem-sultanski','prl-rosol-staropolski','prl-schabowe-mortadela','prl-swierzonka','fasolka-chorizo','frytki-seler','golabki-pomidorowe','sos-pieczarkowy','gulasz-wegierski','gulasz-wieprzowy','kotlet-mielony-niespodzianka','kwasnica-goralska','lesny-bigos','flaki-boczniak-rosol','krem-cukinia-rosol','fasolowa-rosol','flaczki-gaski-rosol','pomidorowa-kurkuma-rosol','parowkowa-rosol','pierogi-kapusta-grzyby','pierogi-kaszanka','pierogi-ruskie','placki-ziemniaczane-klasyczne','porka-okrasa','kluski-slaskie-domowe','szare-kopytka','zalewajka-bogata','zupa-cebulowa-pulpeciki','zupa-gulaszowa','zupa-serowa-pulpeciki','corn-dog-air-fryer','pieczony-losos-air-fryer']};
let pickState=null;try{pickState=JSON.parse(localStorage.getItem('kuchnJA-featured-v1'))}catch{}
function featuredChoice(date=new Date(),random=Math.random){
 const h=date.getHours(),m=date.getMonth()+1,meal=h>=5&&h<11?'breakfast':h>=11&&h<16?'lunch':h>=16&&h<22?'evening':'snack',season=m===12||m<=2?'winter':m<=5?'spring':m<=8?'summer':'autumn';
 const labels={breakfast:'Na śniadanie',lunch:'Na obiad',evening:'Na kolację',snack:'Na przekąskę'},seasons={winter:'Zima',spring:'Wiosna',summer:'Lato',autumn:'Jesień'};
 const slot=[date.getFullYear(),m,date.getDate(),meal,season].join('-');
 let candidates=recipes.filter(r=>mealGroups[meal].includes(r.id));if(!candidates.length)candidates=recipes;
 const seasonal=candidates.filter(r=>seasonGroups[season].includes(r.id));if(seasonal.length>1)candidates=seasonal;
 let record=pickState;
 if(!record||record.slot!==slot||!candidates.some(r=>r.id===record.id)){const available=candidates.filter(r=>r.id!==record?.id);const pool=available.length?available:candidates;record={slot,id:pool[Math.floor(random()*pool.length)].id};pickState=record;try{localStorage.setItem('kuchnJA-featured-v1',JSON.stringify(record))}catch{}}
 return {recipe:recipes.find(r=>r.id===record.id),label:labels[meal],season:seasons[season]};
}
function renderFeatured(){const {recipe:r,label,season}=featuredChoice();$('featuredPeriod').textContent=label+' · '+season;$('featured').innerHTML='<article class="featured-card"><button class="featured-open" data-open="'+r.id+'"><img src="'+r.image+'" alt="'+safe(r.title)+'"><div class="featured-text"><small>'+safe(r.category)+'</small><h3>'+safe(r.title)+'</h3>'+(r.description?'<p>'+safe(r.description)+'</p>':'')+'<div class="recipe-meta">'+[r.time,r.portion,r.credit].filter(Boolean).map(safe).join(' · ')+'</div><span class="featured-link">Zobacz przepis →</span></div></button><button class="heart '+(db.fav.includes(r.id)?'on':'')+'" data-fav="'+r.id+'" aria-label="Ulubione: '+safe(r.title)+'" aria-pressed="'+db.fav.includes(r.id)+'">'+(db.fav.includes(r.id)?'♥':'♡')+'</button></article>'}

function fav(id){db.fav=db.fav.includes(id)?db.fav.filter(x=>x!==id):[...db.fav,id];save();render();if(active)updateFav();toast(db.fav.includes(id)?'Dodano do ulubionych':'Usunięto z ulubionych')}
function render(){document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('selected',b.dataset.nav===view));$('home').hidden=view!=='home';$('catalog').hidden=view==='shopping'||view==='home';$('shoppingView').hidden=view!=='shopping';
$('sidecats').innerHTML=cats.map(c=>'<button data-cat="'+safe(c)+'" class="'+(category===c?'selected':'')+'">'+safe(c)+'<span>'+recipes.filter(r=>r.category===c).length+'</span></button>').join('');
$('categories').innerHTML=cats.map(c=>{let list=recipes.filter(r=>r.category===c);return '<button class="cat" data-cat="'+safe(c)+'"><img src="'+list[0].image+'" alt=""><div><strong>'+safe(c)+'</strong><small>'+list.length+' przep.</small></div></button>'}).join('');
if(view==='home'){renderFeatured();$('grid').innerHTML='';return}
if(view==='shopping'){renderShopping();return}
$('chips').innerHTML=(view==='fav'||view==='search'?['Bez filtra',...cats]:cats).map(c=>'<button class="chip '+((category===c||!category&&c==='Bez filtra')?'selected':'')+'" data-filter="'+safe(c)+'">'+safe(c)+'</button>').join('');
const q=norm($('query').value.trim());let list=recipes.filter(r=>(view!=='search'||!!q||!!category)&&(view!=='fav'||db.fav.includes(r.id))&&(!category||r.category===category)&&(!q||norm([r.title,r.category,r.credit,...r.ingredients].join(' ')).includes(q)));if($('sort').value==='az')list.sort((a,b)=>a.title.localeCompare(b.title,'pl'));
$('listTitle').textContent=view==='fav'?'Ulubione':category||'Szukaj przepisu';$('count').textContent=view==='search'&&!q&&!category?'Wpisz nazwę potrawy lub składnika':list.length+' przepisów';
$('grid').innerHTML=list.length?list.map(r=>'<article class="recipe"><button class="recipe-open" data-open="'+r.id+'"><img loading="lazy" src="'+r.image+'" alt="'+safe(r.title)+'"><div class="recipe-info"><small>'+safe(r.category)+'</small><h3>'+safe(r.title)+'</h3><div class="recipe-meta">'+[r.time,r.portion,r.credit].filter(Boolean).map(safe).join(' · ')+'</div></div></button><button class="heart '+(db.fav.includes(r.id)?'on':'')+'" data-fav="'+r.id+'" aria-label="Ulubione: '+safe(r.title)+'" aria-pressed="'+db.fav.includes(r.id)+'">'+(db.fav.includes(r.id)?'♥':'♡')+'</button></article>').join(''):'<div class="empty">'+(view==='fav'&&!db.fav.length?'Nie masz jeszcze ulubionych przepisów. Kliknij serduszko przy wybranej potrawie.':view==='search'&&!q&&!category?'Wpisz hasło, aby znaleźć przepis.':'Nie znaleziono przepisów. Zmień wyszukiwane hasło lub kategorię.')+'</div>'}
function openRecipe(id){hideDetailNotice();active=recipes.find(r=>r.id===id);if(!active)return;cook=false;step=Math.max(0,Math.min(active.steps.length-1,Number(db.steps[id])||0));renderDetail();$('detail').showModal();$('detail').scrollTop=0;history.replaceState(null,'','#przepis='+id)}
function closeRecipe(){hideDetailNotice();if($('detail').open)$('detail').close();active=null;history.replaceState(null,'',location.pathname+location.search)}
function renderDetail(){if(!active)return;const r=active,done=selectedIngredients(r),pending=getPending(r),checked=new Set([...done,...pending]);$('detailBody').innerHTML='<div class="detail-top"><button class="plain" id="closeRecipe">← Wróć</button><div class="actions"><button class="plain" id="detailFav"></button><button class="plain" id="printRecipe">Drukuj</button></div></div><div class="detail-cover"><img src="'+r.image+'" alt="'+safe(r.title)+'"><div class="detail-intro"><small>'+safe(r.category)+'</small><h1>'+safe(r.title)+'</h1>'+(r.credit?'<p><strong>'+safe(r.credit)+'</strong></p>':'')+(r.description?'<p>'+safe(r.description)+'</p>':'')+'<div class="meta">'+[r.time,r.portion,r.difficulty].filter(Boolean).map(t=>'<span>'+safe(t)+'</span>').join('')+'</div></div></div><div class="detail-cols"><section class="panel"><h2>Składniki</h2><p class="progress" id="checkCount">'+safe(ingredientStatus(r,done,pending))+'</p>'+r.ingredients.map((s,i)=>'<label class="check"><input type="checkbox" data-ingredient="'+i+'" '+(checked.has(i)?'checked':'')+'><span>'+safe(s)+'</span></label>').join('')+'<div class="actions" style="margin-top:14px"><button class="primary" id="addSelectedShopping" '+(pending.length?'':'disabled')+'>Dodaj do listy zakupów</button><button class="plain" id="resetChecks">Usuń składniki z zakupów</button></div></section><section class="panel"><h2>Przygotowanie</h2><div class="cookbar"><button class="primary" id="cookMode">'+(cook?'Pokaż wszystkie kroki':'Gotuj krok po kroku')+'</button></div><div id="stepArea"></div>'+(r.tip?'<div class="tip"><strong>Wskazówka</strong><br>'+safe(r.tip)+'</div>':'')+(r.serving?'<div class="tip"><strong>Podanie</strong><br>'+safe(r.serving)+'</div>':'')+'</section></div><div class="detail-extra"><section class="panel"><h2>Moje notatki</h2><textarea id="note" class="notes" placeholder="Zapisz własne uwagi…">'+safe(db.notes[r.id]||'')+'</textarea><button class="primary" id="saveNote">Zapisz notatkę</button></section></div>';
updateFav();renderSteps()}
function updateFav(){if(!active||!$('detailFav'))return;$('detailFav').textContent=db.fav.includes(active.id)?'♥ Ulubione':'♡ Ulubione';$('detailFav').setAttribute('aria-pressed',db.fav.includes(active.id))}
function renderSteps(){let r=active;const s=(t,i)=>'<div class="step '+(cook?'active':'')+'"><span class="step-num">'+(i+1)+'</span><p>'+safe(t)+'</p></div>';$('stepArea').innerHTML=cook?s(r.steps[step],step)+'<p class="progress">Krok '+(step+1)+' z '+r.steps.length+'</p><div class="cookbar"><button class="plain" id="prevStep" '+(step===0?'disabled':'')+'>← Poprzedni</button><button class="primary" id="nextStep">'+(step===r.steps.length-1?'Zakończ':'Następny →')+'</button></div>':r.steps.map(s).join('');$('cookMode').textContent=cook?'Pokaż wszystkie kroki':'Gotuj krok po kroku'}
function newShopId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,11)}
function sourceMatch(e,r,i,part){return e.source?.recipeId===r.id&&e.source.index===i&&(part===undefined||e.source.part===part)}
function selectedIngredients(r){return r.ingredients.flatMap((text,i)=>Shopping.split(text).every((_,part)=>db.shopping.some(e=>sourceMatch(e,r,i,part)))?[i]:[])}
function updateChecks(){db.checks=Object.fromEntries(recipes.map(r=>[r.id,selectedIngredients(r)]).filter(([,arr])=>arr.length))}
function getPending(r){
 const done=new Set(selectedIngredients(r));return [...(pendingIngredients.get(r.id)||[])].filter(i=>!done.has(i));
}
function ingredientStatus(r,done=selectedIngredients(r),pending=getPending(r)){
 return done.length+' / '+r.ingredients.length+' na liście zakupów'+(pending.length?' · '+pending.length+' do dodania':'');
}
function syncDetailChecks(){
 if(!active)return;
 const done=selectedIngredients(active),pending=getPending(active),checked=new Set([...done,...pending]);
 document.querySelectorAll('#detailBody [data-ingredient]').forEach(x=>x.checked=checked.has(Number(x.dataset.ingredient)));
 $('checkCount').textContent=ingredientStatus(active,done,pending);
 $('addSelectedShopping').disabled=!pending.length;
}
function hideDetailNotice(){
 clearTimeout(detailNoticeTimer);$('detailNotice').classList.remove('visible');$('detailNoticeText').textContent='';
}
function showDetailNotice(text){
 hideDetailNotice();$('detailNoticeText').textContent=text;$('detailNotice').classList.add('visible');
 detailNoticeTimer=setTimeout(hideDetailNotice,2500);
}
function toggleIngredient(r,i,checked){
 if(!r||!Number.isInteger(i)||i<0||i>=r.ingredients.length)return;
 const pending=new Set(getPending(r)),committed=selectedIngredients(r).includes(i);
 if(checked){if(!committed)pending.add(i);}
 else{pending.delete(i);}
 if(pending.size)pendingIngredients.set(r.id,pending);else pendingIngredients.delete(r.id);
 if(!checked&&committed){setIngredientSelection(r,i,false);updateShoppingState();}
 else syncDetailChecks();
}
function confirmShopping(r){
 if(!r)return;
 const pending=getPending(r);if(!pending.length)return;
 const count=db.shopping.length;
 pending.forEach(i=>setIngredientSelection(r,i,true));pendingIngredients.delete(r.id);
 updateShoppingState();
 if(db.shopping.length>count)showDetailNotice('Dodano do listy zakupów');
}
function migrateShopping(stored){
 const d={...blank(),...stored};d.shopping=[];d.checks={};
 const old=Array.isArray(stored.shopping)?stored.shopping:[];
 const v2=stored.shoppingVersion===2;
 const usedSources=new Set();
 for(const row of old){
  if(!row||typeof row.text!=='string'||!row.text.trim())continue;
  const parts=v2?[row.text]:Shopping.split(row.text);
  let linked=null;
  if(!v2){
   // Stare odhaczenie informowało o przygotowaniu, a nie o zakupach.
   // Powiąż tylko jednoznaczne pozycje obecne jednocześnie w obu listach.
   const matches=[];for(const r of recipes)for(const i of (Array.isArray(stored.checks?.[r.id])?stored.checks[r.id]:[])){if(r.ingredients[i]===row.text)matches.push({recipeId:r.id,index:i})}
   if(matches.length===1)linked=matches[0];
  }
  for(const [part,text] of parts.entries()){
   let src=v2?row.source:linked?{...linked,part}:null;
   if(src){const r=recipes.find(x=>x.id===src.recipeId);if(!r||!Number.isInteger(src.index)||!Number.isInteger(src.part)||!r.ingredients[src.index]||Shopping.split(r.ingredients[src.index])[src.part]!==text)src=null}
   if(src){const k=JSON.stringify([src.recipeId,src.index,src.part]);if(usedSources.has(k))continue;usedSources.add(k)}
   d.shopping.push({id:part===0&&typeof row.id==='string'?row.id:newShopId(),text,done:row.done===true,...(src?{source:src}:{})});
  }
 }
 d.shoppingVersion=2;return d;
}
function updateShoppingState(){updateChecks();save();syncDetailChecks();if(view==='shopping')renderShopping()}
function resetPurchasedGroup(text){const k=Shopping.parse(text).key;for(const e of db.shopping){if(e.done&&Shopping.parse(e.text).key===k)e.done=false}}
function shopAdd(text){
 for(const part of Shopping.split(text)){
  resetPurchasedGroup(part);db.shopping.push({id:newShopId(),text:part,done:false});
 }
}
function setIngredientSelection(r,i,checked){
 if(!r||!Number.isInteger(i)||i<0||i>=r.ingredients.length)return;
 if(!checked){db.shopping=db.shopping.filter(e=>!sourceMatch(e,r,i));return}
 Shopping.split(r.ingredients[i]).forEach((text,part)=>{
  if(db.shopping.some(e=>sourceMatch(e,r,i,part)))return;
  resetPurchasedGroup(text);db.shopping.push({id:newShopId(),text,done:false,source:{recipeId:r.id,index:i,part}});
 });
}
function removeShopGroup(groupKey){db.shopping=db.shopping.filter(e=>Shopping.parse(e.text).key!==groupKey);updateShoppingState()}
function markShopGroup(groupKey,done){for(const e of db.shopping)if(Shopping.parse(e.text).key===groupKey)e.done=done;updateChecks();save()}
function removeDoneGroups(){
 const keys=new Set(Shopping.groups(db.shopping).filter(g=>g.done).map(g=>g.key));
 db.shopping=db.shopping.filter(e=>!keys.has(Shopping.parse(e.text).key));updateShoppingState()
}
function renderShopping(){const groups=Shopping.groups(db.shopping);$('shoppingList').innerHTML=groups.length?groups.map(g=>'<div class="shopping-row"><label class="check"><input type="checkbox" data-shop-check="'+safe(g.key)+'" '+(g.done?'checked':'')+'><span><strong>'+safe(g.name)+'</strong>'+(g.amount?'<small class="shopping-amount">'+safe(g.amount)+'</small>':'')+'</span></label><button data-shop-remove="'+safe(g.key)+'" aria-label="Usuń '+safe(g.name)+'">×</button></div>').join(''):'<div class="empty">Lista jest pusta. Dodaj produkt lub składniki z przepisu.</div>'}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if(d.nav!==undefined){nav(d.nav);return}if(d.cat!==undefined){nav('category',d.cat);return}if(d.filter!==undefined){category=d.filter==='Bez filtra'?'':d.filter;render();return}if(d.open){openRecipe(d.open);return}if(d.fav){fav(d.fav);return}if(d.shopRemove!==undefined){removeShopGroup(d.shopRemove);return}
switch(b.id){case 'searchFocus':if(view==='shopping'||view==='home'||view==='category'||view==='fav')nav('search');$('query').scrollIntoView({block:'center'});$('query').focus();break;case 'clear':$('query').value='';render();break;case 'closeRecipe':closeRecipe();break;case 'detailFav':fav(active.id);break;case 'printRecipe':window.print();break;case 'addSelectedShopping':confirmShopping(active);break;case 'resetChecks':if(active){pendingIngredients.delete(active.id);db.shopping=db.shopping.filter(e=>e.source?.recipeId!==active.id);updateShoppingState();toast('Usunięto składniki tego przepisu z zakupów')}break;case 'cookMode':cook=!cook;renderSteps();break;case 'prevStep':if(step>0)step--;db.steps[active.id]=step;save();renderSteps();break;case 'nextStep':if(step<active.steps.length-1){step++;db.steps[active.id]=step;save();renderSteps()}else{cook=false;step=0;db.steps[active.id]=0;save();renderSteps();toast('Gotowe! Smacznego!')}break;case 'saveNote':db.notes[active.id]=$('note').value;save();toast('Zapisano notatkę');break;case 'removeDone':removeDoneGroups();break;case 'backupMobile':case 'backup':$('backupDialog').showModal();break;case 'backupClose':$('backupDialog').close();break;case 'export':{let blob=new Blob([JSON.stringify({app:'Gotuj z kuchnJA',version:2,data:db},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Gotuj_z_kuchnJA_kopia_'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break}case 'import':$('importFile').click();break;case 'install':if(installPrompt){installPrompt.prompt();installPrompt=null;$('install').hidden=true}break}
});
document.addEventListener('change',e=>{const x=e.target;if(x.dataset.ingredient!==undefined&&active){toggleIngredient(active,Number(x.dataset.ingredient),x.checked)}if(x.dataset.shopCheck!==undefined){markShopGroup(x.dataset.shopCheck,x.checked)}});
$('shoppingForm').addEventListener('submit',e=>{e.preventDefault();let s=$('shoppingInput').value.trim();if(s){shopAdd(s);updateShoppingState();$('shoppingInput').value=''}});$('query').addEventListener('input',render);$('sort').addEventListener('change',render);
$('detail').addEventListener('close',()=>{hideDetailNotice();active=null;history.replaceState(null,'',location.pathname+location.search)});
$('importFile').addEventListener('change',async e=>{try{const obj=JSON.parse(await e.target.files[0].text());let a=obj.data;if(obj.app!=='Gotuj z kuchnJA'||!a||!Array.isArray(a.fav)||!Array.isArray(a.shopping)||!a.shopping.every(x=>typeof x.id==='string'&&typeof x.text==='string'&&typeof x.done==='boolean')||!a.fav.every(x=>typeof x==='string')||!['notes','checks','steps'].every(k=>a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))||!Object.values(a.notes).every(x=>typeof x==='string')||!Object.values(a.checks).every(x=>Array.isArray(x)&&x.every(Number.isInteger))||!Object.values(a.steps).every(Number.isInteger))throw Error();if(confirm('Zastąpić aktualne dane zapisane w aplikacji zawartością kopii?')){db=migrateShopping(a);pendingIngredients.clear();updateShoppingState();render();toast('Przywrócono kopię danych');$('backupDialog').close()}}catch{toast('Nieprawidłowy plik kopii danych')}finally{e.target.value=''}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update().catch(()=>{})).catch(()=>{});
updateChecks();save();render();setInterval(()=>{if(view==='home')renderFeatured()},60000);if(location.hash.startsWith('#przepis='))openRecipe(location.hash.slice(9));
