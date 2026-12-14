const CACHE='kuchnja-v1013';
const FILES=["./", "./index.html", "./app.js", "./recipes.js", "./manifest.webmanifest", "./assets/chef-cutout.webp", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/photos/brukselka.webp", "./assets/photos/jajecznica.webp", "./assets/photos/kaszanka.webp", "./assets/photos/krewetki.webp", "./assets/photos/mini-placuszki.webp", "./assets/photos/nalesniki-waniliowe.webp", "./assets/photos/pajda-roksi.webp", "./assets/photos/pasta.webp", "./assets/photos/placki-bananowe.webp", "./assets/photos/placki-chips.webp", "./assets/photos/qurrito.webp", "./assets/photos/roladki.webp", "./assets/photos/sajgonki.webp", "./assets/photos/swojska-pajda.webp", "./assets/photos/wykwintne-nalesniki.webp", "./assets/photos/babeczki-pomidorowe.webp", "./assets/photos/bulki-preclowe.webp", "./assets/photos/chlebek-rwany.webp", "./assets/photos/kinder-ciasto.webp", "./assets/photos/makowiec-gwiazda.webp", "./assets/photos/oponki.webp", "./assets/photos/poledwiczka-wedzenie.webp", "./assets/photos/salceson-domowy.webp", "./assets/photos/schab-wedzenie.webp", "./assets/photos/slonina-wedzenie.webp", "./assets/photos/szynka-wedzenie.webp", "./assets/photos/boczek-plat-wedzenie.webp", "./assets/photos/boczek-rolowany-wedzenie.webp", "./assets/photos/kielbasa-cienka-dziczyzna.webp", "./assets/photos/schab-dojrzewajacy.webp", "./assets/photos/indyk-szynkowar.webp", "./assets/photos/karkowka-sloik.webp", "./assets/photos/karkowka-wedzenie.webp", "./assets/photos/kielbasa-biala.webp", "./assets/photos/kiszka-ziemniaczana.webp", "./assets/photos/pasztet-wielkanoc.webp", "./assets/photos/wigilia-barszcz-czerwony.webp", "./assets/photos/wigilia-grzybowa.webp", "./assets/photos/wigilia-karp.webp", "./assets/photos/wigilia-kompot.webp", "./assets/photos/wigilia-lazanki.webp", "./assets/photos/wigilia-sledzie-czosnkowe.webp", "./assets/photos/wigilia-sledzik-cebulka.webp", "./assets/photos/wigilia-tatar-sledz.webp", "./assets/photos/salatka-ziemniaczana.webp", "./assets/photos/smalec-fasola.webp", "./assets/photos/smalec-wiejski.webp", "./assets/photos/tatar-wolowy-kromka.webp", "./assets/photos/wegeburger-bulgur.webp", "./assets/photos/zapiekanki-bagietka.webp", "./assets/photos/prl-awanturka.webp", "./assets/photos/prl-blok-czekoladowy.webp", "./assets/photos/prl-fasolka-bretonsku.webp", "./assets/photos/prl-flaczki-skora-kurczaka.webp", "./assets/photos/prl-zimne-nozki.webp", "./assets/photos/prl-hotdog-pieczarki.webp", "./assets/photos/prl-jajka-majonez.webp", "./assets/photos/wigilia-makaron-mak.webp", "./assets/photos/prl-salatka-jarzynowa.webp", "./assets/photos/prl-kogel-mogel.webp", "./assets/photos/prl-kotlety-jajeczne.webp", "./assets/photos/prl-krem-sultanski.webp", "./assets/photos/prl-rosol-staropolski.webp", "./assets/photos/prl-schabowe-mortadela.webp", "./assets/photos/prl-swierzonka.webp", "./assets/photos/fasolka-chorizo.webp", "./assets/photos/frytki-seler.webp", "./assets/photos/golabki-pomidorowe.webp", "./assets/photos/sos-pieczarkowy.webp", "./assets/photos/gulasz-wegierski.webp", "./assets/photos/gulasz-wieprzowy.webp", "./assets/photos/kotlet-mielony-niespodzianka.webp", "./assets/photos/kwasnica-goralska.webp", "./assets/photos/lesny-bigos.webp", "./assets/photos/flaki-boczniak-rosol.webp", "./assets/photos/krem-cukinia-rosol.webp", "./assets/photos/fasolowa-rosol.webp", "./assets/photos/flaczki-gaski-rosol.webp", "./assets/photos/pomidorowa-kurkuma-rosol.webp", "./assets/photos/parowkowa-rosol.webp", "./assets/photos/pierogi-kapusta-grzyby.webp", "./assets/photos/pierogi-kaszanka.webp", "./assets/photos/pierogi-ruskie.webp", "./assets/photos/placki-ziemniaczane-klasyczne.webp", "./assets/photos/porka-okrasa.webp", "./assets/photos/kluski-slaskie-domowe.webp", "./assets/photos/szare-kopytka.webp", "./assets/photos/zalewajka-bogata.webp", "./assets/photos/zupa-cebulowa-pulpeciki.webp", "./assets/photos/zupa-gulaszowa.webp", "./assets/photos/zupa-serowa-pulpeciki.webp", "./assets/photos/zurek-wielkanocny.webp", "./assets/photos/corn-dog-air-fryer.webp", "./assets/photos/pieczony-losos-air-fryer.webp", "./shopping.js"];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(key=>key.startsWith('kuchnja-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  // A page and its external resources are served from the same versioned cache.
  // Never combine stylesheets from another application version.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(request.mode==='navigate'){
      // Prefer the installed page: one coherent, offline-capable version.
      // An updated worker precaches a fresh page before taking control.
      return await cache.match('./index.html')||await fetch(request);
    }
    const cached=await cache.match(request);
    return cached||await fetch(request);
  })());
});
