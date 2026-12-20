function home(){
 $('app').innerHTML=`<div class="pak">
 <div class="top"><nav>${brand}<div class="links"><a href="#coverage">Coverage</a><a href="#services">Services</a><a href="#faq">FAQs</a></div><div><a href="/login">Log in</a><a class="action" href="/signup">Sign up ↗</a></div></nav></div>
 <div class="mint"><section class="intro">
 <div class="copy"><span class="kicker"><b></b> Pakistan e-commerce shipping</span>
 <h1>Your parcels.<br><em>Our routes.</em></h1>
 <p>Ship across Pakistan with PostEx and Leopards. Book orders, print labels and manage COD payments from one dashboard.</p>
 <div class="join"><a class="action" href="/signup">Create account <span>→</span></a><a class="outline" href="/login">Client login</a></div>
 <small>Local simulation &nbsp;·&nbsp; No live charges or bookings</small></div>
 <div class="art"><div class="orbit"></div><img src="/pak-van.webp" fetchpriority="high" width="1320" height="1140" alt="3D PAK Courier truck with parcels and an orange destination pin"><div class="floatcard"><i>${I('Check',22)}</i><div>Delivered<small>Lahore, PK</small></div></div></div>
 </section></div>
 <section id="coverage"><div class="finder"><div class="finderTitle"><i>${I('MapPin',26)}</i><div><h2>Check city coverage</h2><small>Search the test delivery directory</small></div></div>
 <form onsubmit="event.preventDefault();coverageCheck()"><input id="destination" aria-label="Destination city" required list="citynames" autocomplete="off" placeholder="Enter a city, e.g. Karachi"><datalist id="citynames">${[...new Set([...sampleCities,...leoList.map(r=>r[0])])].sort().map(c=>'<option value="'+esc(c)+'"></option>').join('')}</datalist><button class="action">Check coverage</button></form><div id="answer" role="status"></div></div></section>
 <section id="services"><span class="kicker">Seller tools</span><h2>From booking to payout</h2><div class="tools">${[['FileSpreadsheet','Book your orders','Enter one shipment or upload an Excel file. Review the charges before you pay.'],['Truck','Dispatch & track','Print labels and load sheets, then follow each delivery or return.'],['Wallet','Manage COD','View collections, check settlement status and download monthly invoices.']].map(([icon,t,d])=>'<article><i>'+I(icon,26)+'</i><h3>'+t+'</h3><p>'+d+'</p></article>').join('')}</div></section>
 <section id="faq"><h2>Before you ship</h2><div><details><summary>How do I start?</summary>Sign up with your business details and choose a login ID and password. Your admin approves the account, sets rates and assigns couriers.</details><details><summary>Can I choose my courier?</summary>Your booking screen shows the couriers enabled for your account. If both are enabled, you can select one for each shipment.</details><details><summary>How does payment work?</summary>Pay the shipping fee at booking. Cash on delivery is the separate amount collected from the recipient. All transactions here are simulated.</details></div></section>
 <footer>${brand}<small>© 2026 PAK-Courier</small><a href="/signup">Register your business ↗</a></footer></div>`
}
function coverageCheck(){
 let v=$('destination').value.trim(),k=cityKey(v),key=aliases[k]||k
 let p=sampleCities.find(c=>cityKey(c)===key),l=leoList.find(c=>cityKey(c[0])===key)
 $('answer').innerHTML='<strong>'+esc(v)+'</strong> &nbsp; '+([p?'PostEx':'',l?'Leopards'+(l[2]?' (including Overland)':''):''].filter(Boolean).join(' · ')||'No match. Try another spelling.')+'<small>Directory snapshot only. Booking depends on your account and current courier coverage.</small>'
}
