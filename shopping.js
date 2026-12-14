'use strict';
// Zakupy: każda pozycja jest osobnym wkładem (z przepisu lub ręcznym).
// Sumy są wyliczane na bieżąco, bez utraty powiązań z przepisami.
const Shopping=(()=>{
 const normalize=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/\s+/g,' ').trim();
 const fraction={'½':'0.5','¼':'0.25','¾':'0.75','⅓':'0.3333333333','⅔':'0.6666666667','⅛':'0.125'};
 const numberText=s=>s.replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g,(_,a,b,c)=>String(Number(a)+Number(b)/Number(c))).replace(/(\d)?\s*([½¼¾⅓⅔⅛])/g,(_,n,f)=>String((Number(n)||0)+Number(fraction[f]))).replace(/(\d+)\s*\/\s*(\d+)/g,(_,a,b)=>String(Number(a)/Number(b))).replace(/(\d),(\d)/g,'$1.$2');
 const trim=s=>s.trim().replace(/[.,;]+$/,'').trim();
 const qToken=String.raw`(?:\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|\d+\s*[½¼¾⅓⅔⅛]|\d+(?:[.,]\d+)?|[½¼¾⅓⅔⅛])`;
 const stage=/^(?:opcjonalnie|dodatki|farsz i polanie|farsz|ciasto|polewa|krem|wywar|zupa|pulpeciki|sos|dip)\s*:\s*/i;
 // Use explicit aliases, rather than guessing Polish inflections or merging different product varieties.
 const aliases=[
 ['Jajka',/^(?:jajko|jajka|jajek|jaj)(?: na twardo| ugotowanych na twardo| ugotowane na twardo| surowe| pasteryzowane)?$/],
 ['Jajka przepiórcze',/^jaj(?:ka|ek) przepiorcz(?:e|ych)$/],
 ['Żółtka jaj',/^zolt(?:ka|ek)(?: jaj)?(?: pasteryzowane)?$/],
 ['Cebula',/^cebul(?:a|e|i)?$/],
 ['Cebula czerwona',/^(?:czerwon(?:a|ej|ych) cebul(?:a|e|i)?|cebul(?:a|e|i)? czerwon(?:a|ej|ych))$/],
 ['Cebula biała',/^(?:bial(?:a|ej|ych) cebul(?:a|e|i)?|cebul(?:a|e|i)? bial(?:a|ej|ych))$/],
 ['Czosnek',/^(?:zabkow )?czosn(?:ek|ku)$/],
 ['Czosnek',/^(?:swiezego czosnku|czosnek swiezy)$/],
 ['Czosnek granulowany',/^(?:czosn(?:ek|ku) granulowan(?:y|ego)|granulowanego czosnku)$/],
 ['Czosnek suszony',/^(?:czosn(?:ek|ku) suszon(?:y|ego)|suszonego czosnku)$/],
 ['Marchew',/^marchew(?:ka|ki|ek)?$/],
 ['Ziemniaki',/^ziemniak(?:i|ow)?$/],
 ['Korzeń pietruszki',/^(?:korze[nń]|korzeni|korzenia|korzenie) pietruszki$/],
 ['Seler korzeniowy',/^seler(?:a)?(?: korzeniow(?:y|ego))?(?: \(korzen\))?$/],
 ['Por',/^por(?:a|y)?(?: \(biala czesc\))?$/],
 ['Cukinia',/^cukini(?:a|e|i)$/],
 ['Papryka zielona',/^zielon(?:a|ej) papryk(?:a|i)$|^papryk(?:a|i) zielon(?:a|ej)$/],['Papryka żółta',/^zolt(?:a|ej) papryk(?:a|i)$|^papryk(?:a|i) zolt(?:a|ej)$/],['Papryka czerwona',/^(?:czerwon(?:a|ej|ych)(?: slodk(?:a|ich))? papryk(?:a|i)?|papryk(?:a|i) czerwon(?:a|ej|e))$/],
 ['Jabłka',/^jablk(?:o|a|ek)$/],['Banany',/^banan(?:y|ow|a)?$/],
 ['Gruszki',/^gruszk(?:a|i|ek)$/],['Cytryna',/^cytryn(?:a|y|e)?$/],
 ['Sok z cytryny',/^sok(?:u)? z cytryny$/],
 ['Szczypiorek',/^szczypior(?:ek|ku)$/],['Natka pietruszki',/^natk(?:a|i|e) pietruszki$/],
 ['Koperek świeży',/^(?:swiezy |swiezego )?koper(?:ek|ku)(?: swiez(?:y|ego))?$/],
 ['Koperek suszony',/^(?:suszonego koperku|koper(?:ek|ku) suszon(?:y|ego))$/],
 ['Rukola',/^rukol(?:a|i|e)$/],['Roszponka',/^roszponk(?:a|i|e)$/],
 ['Pieczarki',/^pieczar(?:ka|ki|ek)$/],['Boczniaki',/^boczniak(?:i|ow|a)?$/],
 ['Grzyby suszone',/^(?:suszon(?:e|ych) grzyb(?:y|ow)|grzyb(?:y|ow) suszon(?:e|ych))$/],
 ['Prawdziwki suszone',/^suszon(?:e|ych) prawdziwk(?:i|ow)$/],
 ['Kapusta kiszona',/^kapust(?:a|y|e) kiszon(?:a|ej|e)$/],
 ['Kapusta biała',/^kapust(?:a|y|e) bial(?:a|ej|e)$/],['Kapusta pekińska',/^kapust(?:a|y|e) pekinsk(?:a|iej|e)$/],
 ['Ogórki kiszone',/^ogor(?:ek|ki|kow|ka) kiszon(?:e|ych|y|ego)$/],['Ogórki konserwowe',/^ogor(?:ek|ki|kow|ka) konserwow(?:e|ych|y|ego)$/],
 ['Ogórki świeże',/^ogor(?:ek|ki|kow)(?: swiez(?:y|e|ych))?$/],
 ['Korniszony',/^korniszon(?:y|ow)?$/],['Rzodkiewka',/^rzodkiew(?:ka|ki|ek)$/],
 ['Mąka pszenna',/^mak(?:a|i|e) pszen(?:na|nej|na)$/],
 ['Mąka pszenna typ 450',/^mak(?:a|i|e) pszen(?:na|nej) typ(?:u)? 450$/],
 ['Mąka tortowa',/^mak(?:a|i|e) tortow(?:a|ej)$/],
 ['Mąka ziemniaczana',/^mak(?:a|i|e) ziemniaczan(?:a|ej)$/],
 ['Mąka kukurydziana',/^mak(?:a|i|e) kukurydzian(?:a|ej)$/],
 ['Mąka',/^mak(?:a|i|e)$/],
 ['Bułka tarta',/^bulk(?:a|i|e) tart(?:a|ej)$/],
 ['Panierka panko',/^panierk(?:a|i) panko$|^panko$/],
 ['Cukier',/^cuk(?:ier|ru)$/],['Cukier puder',/^cuk(?:ier|ru) puder$/],
 ['Cukier waniliowy',/^cuk(?:ier|ru) waniliow(?:y|ego)$/],
 ['Cukier brązowy',/^cuk(?:ier|ru) brazow(?:y|ego)$/],
 ['Miód',/^miod(?:u)?$/],['Kakao',/^kakao$/],
 ['Drożdże suche',/^(?:suchych drozdzy|drozdze suche)$/],
 ['Drożdże świeże',/^(?:swiezych drozdzy|drozdze swieze)$/],
 ['Proszek do pieczenia',/^prosz(?:ek|ku) do pieczenia$/],
 ['Soda oczyszczona',/^sod(?:a|y) oczyszczon(?:a|ej)$/],
 ['Masło',/^masl(?:o|a)$/],['Masło klarowane',/^masl(?:o|a) klarowan(?:e|ego)$/],
 ['Mascarpone',/^(?:ser(?:ka|ek) )?mascarpone$/],
 ['Twaróg półtłusty',/^(?:twar(?:og|ogu) poltlust(?:y|ego)|ser(?:a|ka|ek)? (?:bialego )?poltlust(?:y|ego)(?: \(twarog\))?)$/],
 ['Twaróg półtłusty',/^serka poltlustego \(twarogu\)$|^sera bialego poltlustego \(twarog\)$/],['Twaróg',/^twar(?:og|ogu)$/],
 ['Serek śmietankowy',/^ser(?:ek|ka) smietankow(?:y|ego)$/],
 ['Ser żółty',/^(?:zoltego sera|ser(?:a)? zolty)$/],
 ['Mleko',/^mlek(?:o|a)$/],['Mleko w proszku',/^(?:pelnego )?mlek(?:a|o) w proszku$/],
 ['Maślanka',/^maslank(?:a|i)$/],['Śmietana 18%',/^smietan(?:a|y) 18%$/],
 ['Śmietana 30%',/^smietan(?:a|y) 30%$/],['Śmietanka 18%',/^smietank(?:a|i) 18%$/],
 ['Śmietanka 30%',/^smietank(?:a|i) 30%$/],['Śmietana kwaśna',/^kwasnej smietany$|^kwasna smietana$/],
 ['Jogurt naturalny',/^jogurt(?:u)? naturaln(?:y|ego)$/],
 ['Olej',/^olej(?:u)?$/],['Olej rzepakowy',/^olej(?:u)? rzepakow(?:y|ego)$/],
 ['Olej słonecznikowy',/^olej(?:u)? slonecznikow(?:y|ego)$/],
 ['Oliwa z oliwek',/^oliw(?:a|y)(?: z oliwek)?$/],['Smalec',/^smal(?:ec|cu)$/],
 ['Sól',/^(?:zwyklej )?sol(?:i)?(?: zwyklej| kuchennej)?$/],
 ['Sól gruboziarnista',/^sol(?:i)? gruboziarnist(?:a|ej)$/],
 ['Sól kamienna niejodowana',/^sol(?:i)? kamienn(?:a|ej) niejodowan(?:a|ej)$/],
 ['Sól morska',/^sol(?:i)? morsk(?:a|iej)$/],
 ['Pieprz czarny',/^pieprz(?:u)?(?: mielon(?:y|ego))?$/],
 ['Pieprz czarny',/^(?:czarnego pieprzu|pieprz(?:u)? czarn(?:y|ego)(?: mielon(?:y|ego))?|mielonego czarnego pieprzu)$/],
 ['Pieprz biały',/^(?:bialego pieprzu|pieprz(?:u)? bial(?:y|ego))$/],
 ['Pieprz ziołowy',/^pieprz(?:u)? ziolow(?:y|ego)$/],
 ['Majeranek',/^(?:suszonego )?majeran(?:ek|ku)$/],['Oregano',/^(?:suszonego )?oregano$/],
 ['Tymianek',/^tymian(?:ek|ku)$/],['Kminek',/^kmin(?:ek|ku)$/],
 ['Kolendra',/^kolendr(?:a|y)$/],['Kurkuma',/^kurkum(?:a|y)$/],
 ['Gałka muszkatołowa',/^(?:mielonej )?galk(?:a|i) muszkatolow(?:a|ej)$/],
 ['Imbir',/^imbir(?:u)?$/],['Liść laurowy',/^(?:lisc|liscie|lisci)(?: laurow(?:y|e|ych))$/],
 ['Ziele angielskie',/^(?:ziaren )?ziel(?:e|a) angielsk(?:ie|iego)$/],
 ['Papryka słodka',/^(?:slodk(?:a|iej) papryk(?:a|i)|papryk(?:a|i) slodk(?:a|iej))$/],
 ['Papryka ostra',/^(?:ostr(?:a|ej) papryk(?:a|i)(?: mielon(?:a|ej))?|papryk(?:a|i)(?: mielon(?:a|ej))? ostr(?:a|ej))$/],
 ['Papryka słodka wędzona',/^(?:slodk(?:a|iej) (?:wedzon(?:a|ej) )?papryk(?:a|i) wedzon(?:a|ej)|papryk(?:a|i) slodk(?:a|iej) wedzon(?:a|ej)|slodk(?:a|iej) wedzon(?:a|ej) papryk(?:a|i))$/],
 ['Żelatyna',/^zelatyn(?:a|y)$/],['Musztarda',/^musztard(?:a|y)$/],
 ['Musztarda sarepska',/^musztard(?:a|y) sarepsk(?:a|iej)$/],['Majonez',/^majonez(?:u)?(?: \(klasycznego lub domowego z pasteryzowanych jaj\))?$/],
 ['Ketchup',/^ketchup(?:u)?$/],['Sos sojowy',/^sos(?:u)? sojow(?:y|ego)$/],['Sos sojowy ciemny',/^ciemnego sosu sojowego$|^sos sojowy ciemny$/],
 ['Sos rybny',/^sos(?:u)? rybn(?:y|ego)$/],['Koncentrat pomidorowy',/^koncentrat(?:u)? pomidorow(?:y|ego)$/],
 ['Przecier pomidorowy',/^przecier(?:u)? pomidorow(?:y|ego)$/],
 ['Pomidory w puszce',/^pomidor(?:y|ow)(?: krojon(?:e|ych) w puszce| bez skorki)$/],['Pomidory',/^pomidor(?:y|ow)$/],
 ['Groszek konserwowy',/^grosz(?:ek|ku) konserwow(?:y|ego)$/],
 ['Fasola biała w puszce',/^(?:bial(?:a|ej) fasol(?:a|i)(?: z puszki(?: po odsaczeniu)?)?|fasol(?:a|i) bial(?:a|ej))$/],
 ['Fasola biała sucha',/^suchej bialej fasoli$/],
 ['Ryż',/^ryz(?:u)?$/],['Kasza manna',/^kasz(?:a|y) mann(?:a|y)$/],
 ['Makaron',/^makaron(?:u)?$/],['Makaron łazanki',/^makaron(?:u)? lazanki$/],
 ['Rodzynki',/^rodzyn(?:ki|ek)(?: \(sultanek\))?$/],['Suszone śliwki',/^suszon(?:e|ych) sliw(?:ki|ek)(?: bez pestek)?$/],
 ['Herbatniki',/^herbatnik(?:i|ow)?$/],['Czekolada biała',/^bial(?:a|ej) czekolad(?:a|y)$/],
 ['Czekolada mleczna',/^mleczn(?:a|ej) czekolad(?:a|y)$/],
 ['Chleb wiejski',/^wiejski chleb$|^chleb wiejski$|^chleba wiejskiego$/],
 ['Chleb',/^chleb(?:a)?$/],['Pieczywo',/^pieczyw(?:o|a)$/],
 ['Boczek wędzony',/^(?:wedzon(?:y|ego) bocz(?:ek|ku)|bocz(?:ek|ku) wedzon(?:y|ego))$/],
 ['Boczek surowy',/^(?:surow(?:y|ego) bocz(?:ek|ku)|bocz(?:ek|ku) surow(?:y|ego))$/],
 ['Boczek',/^bocz(?:ek|ku)$/],['Słonina',/^slonin(?:a|y)(?: wieprzow(?:a|ej))?$/],
 ['Słonina wędzona',/^(?:wedzonej sloniny|slonina wedzona)$/],
 ['Kiełbasa wiejska',/^(?:wiejsk(?:a|iej) kielbas(?:a|y)|kielbas(?:a|y) wiejsk(?:a|iej))$/],
 ['Kiełbasa wędzona',/^(?:wedzon(?:a|ej) kielbas(?:a|y)|kielbas(?:a|y) wedzon(?:a|ej))$/],
 ['Biała kiełbasa',/^(?:bial(?:a|ej|e) kielbas(?:a|y|ki)|kielbas(?:a|y) bial(?:a|ej))$/],
 ['Chorizo',/^(?:kielbas(?:a|y) )?chorizo$/],['Kaszanka',/^kaszank(?:a|i|ek)$/],
 ['Parówki',/^parow(?:ka|ki|ek)$/],['Szynka parmeńska',/^szynk(?:a|i) parmenska$|^szynki parmenskiej$/],
 ['Szynka',/^szynk(?:a|i)$/],['Karkówka wieprzowa',/^(?:surowej )?karkowk(?:a|i)(?: wieprzow(?:a|ej))?(?: bez kosci)?$/],
 ['Łopatka wieprzowa',/^lopatk(?:a|i) wieprzow(?:a|ej)$/],['Podgardle wieprzowe',/^podgardl(?:e|a) wieprzow(?:e|ego)$/],
 ['Mięso mielone wieprzowe',/^(?:miesa mielonego wieprzowego|mielonej wieprzowiny|wieprzowina mielona)(?: \(np. lopatki\))?$/],
 ['Wołowina',/^wolowin(?:a|y)$/],['Filet z łososia',/^filet(?:y|ow)? z lososia$/],
 ['Woda',/^wod(?:a|y)$/],['Schab wieprzowy',/^schab(?:u)? wieprzow(?:y|ego)(?: bez kosci)?$/],['Ocet',/^(?:ocet|octu)$/],['Ser tarty',/^ser(?:a)? tarty(?: \(np. zolty\))?$/],['Herbatniki maślane',/^herbatnik(?:i|ow) maslan(?:e|ych)$/],['Kostka grzybowa',/^grzybowa$|^kostka grzybowa$/],['Bulion',/^bulion(?:u)?$/],['Rosół drobiowy',/^(?:domowego )?rosol(?:u)? drobiow(?:y|ego)$/],['Rosół domowy',/^domowego rosolu(?: \(np. z kurczaka\))?$|^rosol domowy$/],['Olej lub masło',/^(?:olej(?:u)? lub masl(?:a|o)|masl(?:a|o) lub olej(?:u)?)$/],['Olej lub smalec',/^(?:olej(?:u)? lub smal(?:ec|cu)|smal(?:ec|cu) lub olej(?:u)?)$/],
 ];
 const prepWords=/\b(?:maly|mala|male|malych|sredni|srednia|srednie|srednich|duzy|duza|duze|duzych|drobny|drobna|drobne|cienki|cienkie|cienkich|swiezy|swieza|swieze|swiezo|mielony|mielonego|posiekany|posiekanego|posiekanej|pokrojona|pokrojonych|obranych|obrane|obrana|ugotowanych|ugotowane|surowych|surowe|roztopionego|miekkiego|letniego|cieplej|goracej|zimnej|dobrze schlodzonej|roztartego|rozgniecionych|sredniej|gotowych|kwasne|dojrzala)\b/g;
 const prepTail=/\s+(?:do (?:smaku|smazenia|podania|posypania|dekoracji|obtoczenia|panierowania|zageszczenia|skropienia|posmarowania|gotowania jajek|nadzi[eę]wania)|pokrojonych w kostke|w temperaturze pokojowej|ugotowanych dzien wczesniej i przechowanych w lodowce|na twardo|po odsaczeniu)(?:\s.*)?$/;
 const usage=/^(?:do smaku|opcjonalnie|ciasto|farsz|farsz i polanie|krem|polewa|spod i warstwy|dip|sos|zupa|wywar|pulpeciki|kotlety|do [\w ]+|na maslo ziolowe|rozmiar m|przecisniete|lekko rozgniecionych|mączystych|maczystych|pokrojonych|plastry|bez pestek|bez skorki|do smaku|doprawiaj do smaku|lub do przykrycia|lub kawalek|mieszan[ey]|gotowych do spozycia|pasteryzowane, jesli .*)$/;
 function canonical(name) {
  let n=normalize(name).replace(stage,'').replace(/\s*\(([^()]*)\)/g,(whole,inside)=>usage.test(inside.trim())||/^(?:ok\.\s*)?[\d½¼¾⅓⅔].*(?:g|kg|ml|szklanki|sztuki|plastr|dzwonk|cm)\b/.test(inside.trim())?'':whole).replace(/\s*\+ do obtaczania$/,'').replace(prepTail,'').trim();
  let m=aliases.find(([label,rx])=>rx.test(n));
  if(!m){
   const simpler=n.replace(prepWords,' ').replace(/\s+/g,' ').trim();
   m=aliases.find(([label,rx])=>rx.test(simpler));
   if(m)n=simpler;
  }
  // Keep alternatives and unrecognized names as written rather than conflating distinct ingredients.
  if(m)return {key:normalize(m[0]),name:m[0]};
  const original=trim(name);
  return {key:n||normalize(original),name:(original[0]||'').toLocaleUpperCase('pl')+original.slice(1)};
 }
 const units=[
  [/^(?:kg|kilogram(?:y|ow)?)$/,'g',1000],[/^(?:dkg|dag|dekagram(?:y|ow)?)$/,'g',10],[/^(?:g|gram(?:y|ow)?)$/,'g',1],
  [/^(?:l|lit(?:r|ra|ry|row))$/,'ml',1000],[/^(?:ml|mililitr(?:y|ow)?)$/,'ml',1],
  [/^lyzecz(?:ka|ki|ek|ce|ke)$/,'łyżeczka',1],[/^lyz(?:ka|ki|ek|ce|ke)$/,'łyżka',1],
  [/^szklank(?:a|i|ek|e)$/,'szklanka',1],[/^szt(?:\.|uka|uki|uk)?$/,'szt.',1],
  [/^zab(?:ek|ki|kow)$/,'ząbek',1],[/^glow(?:ka|ki|ek)$/,'główka',1],
  [/^pusz(?:ka|ki|ek)$/,'puszka',1],[/^pecz(?:ek|ki|kow)$/,'pęczek',1],
  [/^opakowani(?:e|a|en)$/,'opakowanie',1],[/^toreb(?:ka|ki|ek)$/,'torebka',1],
  [/^krom(?:ka|ki|ek)$/,'kromka',1],[/^kost(?:ka|ki|ek)$/,'kostka',1],
  [/^plastr(?:y|ow|a)?$/,'plaster',1],[/^plat(?:y|ow|a)?$/,'płat',1],
  [/^ziarn(?:o|a)?$|^ziaren$/,'ziarno',1],[/^lask(?:a|i|ek)$/,'laska',1],
  [/^galaz(?:ka|ki|ek)$/,'gałązka',1],[/^szczypt(?:a|y)?$/,'szczypta',1],
  [/^gars(?:c|ci)$/,'garść',1],
 ];
 const unitOf=w=>units.find(([rx])=>rx.test(normalize(w)));
 // Only split common explicitly listed combinations; alternatives (lub/albo) stay one choice.
 function split(raw){
  const n=normalize(raw).replace(/\s*\([^()]*\)\s*$/,'').replace(/ do smaku$/,'');
  const a=/^(?:sol(?:i)?)[, ]+(?:i )?(?:swiezo mielony )?(pieprz(?: czarny| bialy)?)$/.exec(n);
  if(a)return ['Sól',a[1]==='pieprz bialy'?'Pieprz biały':a[1]==='pieprz czarny'?'Pieprz czarny':'Pieprz'];
  if(n==='pieprz i sol')return ['Pieprz','Sól'];
  if(n==='sol i bialy pieprz')return ['Sól','Pieprz biały'];
  if(n==='cytryna i swiezy koperek')return ['Cytryna','Świeży koperek'];
  if(n==='grzanki i swieza natka pietruszki')return ['Grzanki','Natka pietruszki'];
  if(n==='po 1 papryce zielonej, czerwonej i zoltej')return ['1 zielona papryka','1 czerwona papryka','1 żółta papryka'];
  if(n==='po 1 lyzeczce papryki slodkiej i ostrej')return ['1 łyżeczka papryki słodkiej','1 łyżeczka papryki ostrej'];
  if(n==='po 1 czubatej lyzeczce papryki slodkiej i ostrej')return ['1 czubata łyżeczka papryki słodkiej','1 czubata łyżeczka papryki ostrej'];
  if(n==='po ½ lyzeczki soli i pieprzu')return ['½ łyżeczki soli','½ łyżeczki pieprzu'];
  if(n==='lisc laurowy i ziele angielskie'||n==='ziele angielskie i lisc laurowy')return ['Liść laurowy','Ziele angielskie'];
  if(n==='sol, ostra papryka mielona i pieprz')return ['Sól','Papryka ostra','Pieprz'];
  return [raw];
 }
 function parse(raw){
  let s=trim(String(raw).replace(stage,'')); const original=s;
  let approximate=/^(?:ok\.|około|okolo)\s*/i.test(s);
  s=s.replace(/^(?:ok\.|około|okolo)\s*/i,'');
  // No fabricated total from amounts expressed per litre, per jar, or according to a label.
  if(/^(?:peklosól|sól peklowa)\b/i.test(s)&&/(?:według|zgodna)/i.test(s))return {key:'sol peklowa',name:'Sól peklowa',unit:'',min:null,max:null,approx:false,detail:original};
  if(/\bna (?:1 l wody|każdy słoik|przewidywaną porcję)|ilość według|ilość zgodna|według etykiety|\bna \d+(?:[.,]\d+)?\s*(?:kg|l)\b/i.test(s)){
   const base=s.replace(/\s*,?\s*na (?:1 l wody|każdy słoik|przewidywaną porcję|\d+(?:[.,]\d+)?\s*(?:kg|l))\b.*$/i,'').replace(/,?\s*(?:rozgniecione|lekko rozgniecione)\s*$/i,'').replace(/\s*\($/,'').trim();
   const p=base!==s?parse(base):canonical(original);
   return {...p,unit:'',min:null,max:null,approx:false,detail:original};
  }
  // Normalize only the quantity prefix, maintaining item names in Polish.
  let m=s.match(new RegExp('^('+qToken+')(?:\\s*[–—-]\\s*('+qToken+'))?\\s*([^\\d].*)$'));
  let min=null,max=null,unit='',name=s,detail='';
  if(m){
   min=Number(numberText(m[1]));max=m[2]?Number(numberText(m[2])):min;name=m[3].trim();
   let tokens=name.split(/\s+/),mod='';
   if(/^(?:płask(?:a|ie|iej)|czubat(?:a|e|ej)|duż(?:a|e|ej)|mał(?:a|e|ej))$/i.test(tokens[0])&&unitOf(tokens[1]||'')){mod=normalize(tokens.shift());}
   let u=unitOf(tokens[0]);if(u){tokens.shift();unit=u[1];min*=u[2];max*=u[2];name=tokens.join(' ');if(mod&&['łyżka','łyżeczka'].includes(unit)){unit+=mod.startsWith('plask')?' (płaska)':mod.startsWith('czubat')?' (czubata)':mod.startsWith('duz')?' (duża)':' (mała)'}}
   else unit='szt.';
   // Prefer an explicitly provided equivalent weight or volume, not guessed conversions.
   const eq=name.match(/\(\s*(?:ok\.\s*)?(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(kg|g|ml|l)\b[^)]*\)/i);
   if(eq&&['szklanka','szt.','puszka'].includes(unit)&&!/(?:po ok\.|po )/i.test(name)){
    const uu=unitOf(eq[3]);min=Number(eq[1].replace(',','.'))*uu[2];max=(eq[2]?Number(eq[2].replace(',','.')):Number(eq[1].replace(',','.')))*uu[2];unit=uu[1];approximate=approximate||/ok\./i.test(eq[0]);name=name.replace(eq[0],'').trim();
   }
   const perPack=name.match(/\(po ((?:ok\. )?[^)]+)\)/i);if(perPack){detail='opakowania po '+perPack[1];name=name.replace(perPack[0],'').trim();}
  }else{
   let v=s.match(/^(?:(?:duża|płaska|czubata|mała)\s+)?(garść|szczypta|pęczek|łyżka|łyżeczka|puszka)\s+(.+)$/i);
   if(v){min=max=1;unit=unitOf(v[1])?.[1]||v[1];name=v[2];}
   else if((v=s.match(/^(kilka|odrobina|kawałek|mały kawałek)\s+(.+)$/i))){name=v[2];detail=v[1];}
   else{
    // Product first, amount at the end (manual entry or older recipe).
    v=s.match(/^(.+?)(?:\s+[–—-]\s+|\s*\(\s*|\s+)(?:ok\.\s*)?(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(kg|dkg|dag|g|ml|l|szt\.?|sztuk[ia]?)\s*\)?$/i);
    if(v){let u=unitOf(v[4]);if(u){name=v[1];min=Number(v[2].replace(',','.'))*u[2];max=v[3]?Number(v[3].replace(',','.'))*u[2]:min;unit=u[1];approximate=approximate||/ok\./i.test(s)}}
   }
  }
  if(!name.trim()||min!==null&&(!Number.isFinite(min)||!Number.isFinite(max)||min<=0||max<min))return {...canonical(original),unit:'',min:null,max:null,approx:false,detail:original};
  if(/\+ do obtaczania/i.test(name))detail=detail||'dodatkowo do obtaczania';
  const product=canonical(name);if(unit==='puszka'&&product.name==='Pomidory'){product.key='pomidory w puszce';product.name='Pomidory w puszce'}
  return {...product,unit,min,max,approx:approximate,detail:detail|| (min===null?( /do smaku/i.test(original)?'do smaku':'ilość wg przepisu'):'')};
 }
 function format(n){return Number(n.toFixed(3)).toLocaleString('pl-PL',{maximumFractionDigits:3,useGrouping:false});}
 function unitLabel(u,n){
  const m=u.match(/^([^()]+?)(\s*\(.*\))?$/);if(!m)return u;const base=m[1].trim(),suffix=m[2]||'';
  const forms={'łyżka':['łyżka','łyżki','łyżek'],'łyżeczka':['łyżeczka','łyżeczki','łyżeczek'],'szklanka':['szklanka','szklanki','szklanek'],'ząbek':['ząbek','ząbki','ząbków'],'główka':['główka','główki','główek'],'puszka':['puszka','puszki','puszek'],'pęczek':['pęczek','pęczki','pęczków'],'opakowanie':['opakowanie','opakowania','opakowań'],'torebka':['torebka','torebki','torebek'],'kromka':['kromka','kromki','kromek'],'kostka':['kostka','kostki','kostek'],'plaster':['plaster','plastry','plastrów'],'płat':['płat','płaty','płatów'],'ziarno':['ziarno','ziarna','ziaren'],'laska':['laska','laski','lasek'],'gałązka':['gałązka','gałązki','gałązek'],'szczypta':['szczypta','szczypty','szczypt'],'garść':['garść','garści','garści']};
  if(!forms[base])return u;let i=n===1?0:!Number.isInteger(n)||([2,3,4].includes(n%10)&&![12,13,14].includes(n%100))?1:2;return forms[base][i]+suffix;
 }
 function amount(items){
  const sum=new Map(),extra=new Set();
  for(const p of items){
   if(p.min===null){if(p.detail)extra.add(p.detail);continue}
   const a=sum.get(p.unit)||{min:0,max:0,approx:false};a.min+=p.min;a.max+=p.max;a.approx||=p.approx;sum.set(p.unit,a);
   if(p.detail)extra.add(p.detail);
  }
  const chunks=[...sum].map(([u,v])=>{
   let {min,max}=v;if(u==='g'&&min>=1000){min/=1000;max/=1000;u='kg'}else if(u==='ml'&&min>=1000){min/=1000;max/=1000;u='l'}
   let q=format(min)+(Math.abs(min-max)>1e-7?'–'+format(max):'');return (v.approx?'ok. ':'')+q+' '+unitLabel(u,max);
  });
  // Unspecified amounts are not made up; keep the conditional/unspecified quantity visible.
  const hints=[...extra];return [...chunks,...hints].join(' + ');
 }
 function groups(entries){
  const groups=new Map();
  for(const e of entries){const p=parse(e.text);let g=groups.get(p.key);
   if(!g){g={key:p.key,name:p.name,entries:[],parts:[],done:true};groups.set(p.key,g)}
   g.entries.push(e);g.parts.push(p);g.done&&=e.done;
  }
  return [...groups.values()].map(g=>({...g,amount:amount(g.parts)}));
 }
 return {split,parse,groups,normalize};
})();
