// Fixed demo locations and transfers. Replays are deterministic and carry no customer data.
const locationsData=[
  ['Mumbai','India',72.878,19.076],['Delhi','India',77.209,28.614],['Bengaluru','India',77.595,12.972],['Kolkata','India',88.364,22.573],['Dubai','United Arab Emirates',55.27,25.205],
  ['Chennai','India',80.27,13.08],['Hyderabad','India',78.48,17.385],['Singapore','Singapore',103.82,1.35],['Pune','India',73.86,18.52],['Bangkok','Thailand',100.502,13.756],
  ['London','United Kingdom',-.128,51.51],['Paris','France',2.35,48.86],['Frankfurt','Germany',8.68,50.11],['Istanbul','Turkey',28.98,41.01],['Moscow','Russia',37.62,55.75],
  ['Riyadh','Saudi Arabia',46.68,24.71],['Doha','Qatar',51.53,25.29],['Nairobi','Kenya',36.82,-1.29],['Cape Town','South Africa',18.42,-33.93],['Lagos','Nigeria',3.38,6.52],['Cairo','Egypt',31.24,30.04],
  ['Tokyo','Japan',139.69,35.68],['Hong Kong','Hong Kong',114.17,22.31],['Shanghai','China',121.47,31.23],['Seoul','South Korea',126.98,37.57],['Kuala Lumpur','Malaysia',101.69,3.14],['Jakarta','Indonesia',106.85,-6.21],
  ['Perth','Australia',115.86,-31.95],['Sydney','Australia',151.21,-33.87],['Auckland','New Zealand',174.76,-36.85],['Colombo','Sri Lanka',79.86,6.93],['Dhaka','Bangladesh',90.41,23.81],
  ['New York','United States of America',-74.006,40.71],['Chicago','United States of America',-87.63,41.88],['San Francisco','United States of America',-122.42,37.77],['Toronto','Canada',-79.383,43.65],['Vancouver','Canada',-123.12,49.28],
  ['Mexico City','Mexico',-99.13,19.43],['Bogotá','Colombia',-74.07,4.71],['São Paulo','Brazil',-46.63,-23.55],['Buenos Aires','Argentina',-58.38,-34.6],['Lima','Peru',-77.04,-12.05],['Lisbon','Portugal',-9.14,38.72],['Madrid','Spain',-3.7,40.42],['Sangli','India',74.58,16.85],['Ahmedabad','India',72.57,23.02],['Kathmandu','Nepal',85.32,27.72]
];
const cities=locationsData.map(([name,country,lon,lat],id)=>({name,country,lon,lat,id}));
const batches=[], transfers=[], lastSecond=14*3600+32*60+8;
function addBatch(a,b,isRisk,events){
 const route={a:cities[a],b:cities[b],risk:!!isRisk,id:batches.length,events:[]};
 for(const [age,value,from,to,chain] of events){
   const event={age,value,from,to,chain,route,id:'TX-'+to+(transfers.filter(v=>v.to===to).length+1).toString().padStart(2,'0')};
   route.events.push(event);transfers.push(event);
 }
 batches.push(route);
}
// The original account graphs use the same source, intermediaries, mule and exit in this view.
const accountsByCity=[1,8,0,3,4,5,6,7,2,9];
const caseTimes=[[593,397,0,62,4],[832,879,744,756,738]];
const caseValues=[[720000,560000,710000,540000,1230000],[391000,419000,388000,410000,788000]];
chains.forEach((chain,c)=>transferEdges.forEach(([i,j],k)=>{
 addBatch(accountsByCity[c*5+i],accountsByCity[c*5+j],true,[[caseTimes[c][k],caseValues[c][k],chain[i][0],chain[j][0],chainCodes[c]]]);
}));
const connections=[
 [7,2,0,27],[4,1,0,65],[0,10,0,102],[22,5,0,157],[0,17,0,235],[3,23,0,289],[7,21,0,358],[10,4,0,450],[1,14,0,671],[7,27,0,890],
 [0,15,0],[17,18,0],[13,20,0],[19,10,1],[30,5,0],[12,1,0],[20,4,0],[14,24,0],[17,16,0],[9,21,0],[23,24,0],[22,21,0],[26,28,0],[27,28,0],[28,29,0],[26,25,0],[3,31,0],[46,1,0],[8,44,0],[45,16,0],[11,12,0],[42,43,0],[11,13,0],[10,32,0],[34,21,0],[33,34,0],[35,32,1],[32,37,0],[32,39,0],[37,38,1],[40,39,0],[41,38,0],[38,39,0],[36,34,0],[32,33,0],[19,39,0],[34,28,0],[12,35,0],[18,39,0],[36,35,0],[15,13,0],[28,7,0],[42,19,0],[18,27,0]
];
let seed=39824;
function nextRandom(){seed=seed*16807%2147483647;return seed/2147483647}
for(const [a,b,risk,age] of connections){
 const entries=[[age??Math.floor(1500+nextRandom()*46000)]];
 for(let i=0,n=1+Math.floor(nextRandom()*5);i<n;i++)entries.push([Math.floor(3900+nextRandom()*82380)]);
 addBatch(a,b,risk,entries.map(([seconds])=>[seconds,Math.round(80+nextRandom()**2*(risk?13000:3700))*100,String(50000+a),String(50000+b)]));
}
transfers.sort((a,b)=>a.age-b.age);
const money=amount=>'₹'+amount.toLocaleString('en-IN');
const compact=amount=>amount<1e5?money(amount):'₹'+(amount/(amount>=1e7?1e7:1e5)).toFixed(2)+(amount>=1e7?' Cr':' L');
function clockAt(age,secs=true){
 const t=(86400+lastSecond-age)%86400;
 return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].slice(0,secs?3:2).map(v=>String(v).padStart(2,'0')).join(':')
}

