// Jagttider efter Bekendtgørelse om jagttid for visse pattedyr og fugle m.v.
// BEK nr. 470 af 17. maj 2024 (i kraft 1. juli 2024). Kilde: retsinformation.dk/eli/lta/2024/470
// Perioder: [startDDMM, slutDDMM]; hvis start > slut løber perioden hen over nytår.
// null = ingen jagttid. tid: 'sol' (solopgang-solnedgang), 'and' (1½ t før/efter), 'krage' (1 t før - solnedgang)
(function(){
const REGIONER={
 'Hovedstaden':['Albertslund','Allerød','Ballerup','Bornholm','Brøndby','Dragør','Egedal','Fredensborg','Frederiksberg','Frederikssund','Furesø','Gentofte','Gladsaxe','Glostrup','Gribskov','Halsnæs','Helsingør','Herlev','Hillerød','Hvidovre','Høje-Taastrup','Hørsholm','Ishøj','København','Lyngby-Taarbæk','Rudersdal','Rødovre','Tårnby','Vallensbæk'],
 'Sjælland':['Faxe','Greve','Guldborgsund','Holbæk','Kalundborg','Køge','Lejre','Lolland','Næstved','Odsherred','Ringsted','Roskilde','Slagelse','Solrød','Sorø','Stevns','Vordingborg'],
 'Syddanmark':['Assens','Billund','Esbjerg','Fanø','Fredericia','Faaborg-Midtfyn','Haderslev','Kerteminde','Kolding','Langeland','Middelfart','Nordfyns','Nyborg','Odense','Svendborg','Sønderborg','Tønder','Varde','Vejen','Vejle','Ærø','Aabenraa'],
 'Midtjylland':['Favrskov','Hedensted','Herning','Holstebro','Horsens','Ikast-Brande','Lemvig','Norddjurs','Odder','Randers','Ringkøbing-Skjern','Samsø','Silkeborg','Skanderborg','Skive','Struer','Syddjurs','Viborg','Aarhus'],
 'Nordjylland':['Brønderslev','Frederikshavn','Hjørring','Jammerbugt','Læsø','Mariagerfjord','Morsø','Rebild','Thisted','Vesthimmerland','Aalborg']
};
const SYD_JYL=['Esbjerg','Fanø','Fredericia','Haderslev','Kolding','Sønderborg','Tønder','Varde','Vejen','Vejle','Billund','Aabenraa'];

// Generelle jagttider (bilag 1)
const ARTER=[
 {id:'kronhjort',n:'Kronhjort større end spidshjort',g:'Hovdyr',p:[['16.10','31.12']],hjort:'kron'},
 {id:'kronspids',n:'Kronspidshjort',g:'Hovdyr',p:[['01.09','31.01']],hjort:'kron'},
 {id:'kronhind',n:'Kronhind',g:'Hovdyr',p:[['01.10','31.01']],hjort:'kron'},
 {id:'kronkalv',n:'Kronkalv',g:'Hovdyr',p:[['01.09','29.02']],hjort:'kron'},
 {id:'daahjort',n:'Dåhjort',g:'Hovdyr',p:[['01.09','31.01']],hjort:'daa'},
 {id:'daa',n:'Då og dåkalv',g:'Hovdyr',p:[['01.10','31.01']],hjort:'daa'},
 {id:'sikahjort',n:'Sikahjort',g:'Hovdyr',p:[['01.09','31.01']]},
 {id:'sikahind',n:'Sikahind og -kalv',g:'Hovdyr',p:[['01.10','31.01']]},
 {id:'raabuk',n:'Råbuk',g:'Hovdyr',p:[['16.05','15.07'],['01.10','31.01']]},
 {id:'raa',n:'Rå og rålam',g:'Hovdyr',p:[['01.10','31.01']]},
 {id:'muflonv',n:'Muflonvædder',g:'Hovdyr',p:[['01.09','31.01']]},
 {id:'muflonf',n:'Muflonfår og -lam',g:'Hovdyr',p:[['01.10','31.01']]},
 {id:'vildsvino',n:'Vildsvin, orne',g:'Hovdyr',p:[['01.09','31.01']]},
 {id:'vildsvins',n:'Vildsvin, so og grise',g:'Hovdyr',p:[['01.10','31.01']]},
 {id:'raev',n:'Ræv',g:'Rovdyr',p:[['01.09','31.01']]},
 {id:'hare',n:'Hare',g:'Hare og kanin',p:[['01.11','31.01']]},
 {id:'kanin',n:'Vildkanin',g:'Hare og kanin',p:[['01.11','31.01']]},
 {id:'graaand',n:'Gråand',g:'Ænder',p:[['01.09','31.12']],tid:'and',fisk:true},
 {id:'atling',n:'Atlingand',g:'Ænder',p:[['01.09','31.12']],tid:'and',fisk:true},
 {id:'krikand',n:'Krikand',g:'Ænder',p:[['01.09','31.12']],tid:'and',fisk:true},
 {id:'spidsand',n:'Spidsand',g:'Ænder',p:[['01.09','31.12']],tid:'and',fisk:true},
 {id:'pibeand',n:'Pibeand',g:'Ænder',p:[['01.09','31.12']],tid:'and',fisk:true},
 {id:'skeand',n:'Skeand',g:'Ænder',p:[['01.09','31.12']],tid:'and',fisk:true},
 {id:'knarand',n:'Knarand',g:'Ænder',p:[['01.09','31.12']],tid:'and',fisk:true},
 {id:'troldand',n:'Troldand',g:'Ænder',p:[['01.10','31.01']],tid:'and'},
 {id:'bjergand',n:'Bjergand',g:'Ænder',p:[['01.10','31.01']],tid:'and'},
 {id:'hvinand',n:'Hvinand',g:'Ænder',p:[['01.10','31.01']],tid:'and'},
 {id:'ederfugl',n:'Ederfugl, han',g:'Ænder',p:[['01.10','31.01']],tid:'and',note:'Ingen jagttid i fuglebeskyttelsesområder med ederfugl på udpegningsgrundlaget (F2, F15, F31, F36, F47, F57, F64, F71, F72, F73, F94, F96, F98, F102, F110, F127, F128).'},
 {id:'sortand',n:'Sortand',g:'Ænder',p:[['01.10','31.01']],tid:'and'},
 {id:'graagaas',n:'Grågås',g:'Gæs',p:[['01.09','31.01']],tid:'and',aug:true},
 {id:'canadagaas',n:'Canadagås',g:'Gæs',p:[['01.09','31.01']],tid:'and',aug:true},
 {id:'kortnaeb',n:'Kortnæbbet gås',g:'Gæs',p:[['01.09','31.01']],tid:'and'},
 {id:'blisgaas',n:'Blisgås',g:'Gæs',p:[['01.09','31.01']],tid:'and'},
 {id:'saedgaas',n:'Sædgås',g:'Gæs',p:null,tid:'and'},
 {id:'nilgaas',n:'Nilgås',g:'Gæs',p:[['01.09','31.01']],tid:'and'},
 {id:'agerhoene',n:'Agerhøne',g:'Hønsefugle',p:[['16.09','31.10']]},
 {id:'fasanhoene',n:'Fasanhøne',g:'Hønsefugle',p:[['01.10','31.01']]},
 {id:'fasanhane',n:'Fasanhane',g:'Hønsefugle',p:[['01.10','31.01']]},
 {id:'blishoene',n:'Blishøne',g:'Øvrige fugle',p:[['01.10','31.01']]},
 {id:'bekkasin',n:'Dobbeltbekkasin',g:'Øvrige fugle',p:[['01.09','31.12']]},
 {id:'skovsneppe',n:'Skovsneppe',g:'Øvrige fugle',p:[['01.10','31.01']]},
 {id:'soelvmaage',n:'Sølvmåge',g:'Øvrige fugle',p:[['01.09','31.01']]},
 {id:'ringdue',n:'Ringdue',g:'Øvrige fugle',p:[['11.11','31.01']]},
 {id:'husskade',n:'Husskade',g:'Kragefugle',p:[['01.09','31.01']],tid:'krage'},
 {id:'krage',n:'Krage (grå- og sortkrage)',g:'Kragefugle',p:[['01.09','31.01']],tid:'krage'},
 {id:'bisam',n:'Bisamrotte',g:'Invasive arter',p:[['01.09','31.01']]},
 {id:'sumpbaever',n:'Sumpbæver',g:'Invasive arter',p:[['01.09','31.01']]},
 {id:'vaskebjoern',n:'Vaskebjørn',g:'Invasive arter',p:[['01.09','31.01']]},
 {id:'maarhund',n:'Mårhund',g:'Invasive arter',p:[['01.09','31.01']]},
 {id:'mink',n:'Mink',g:'Invasive arter',p:[['01.09','31.01']]}
];

const K=(...a)=>a; // kommuneliste
// Lokale jagttider (bilag 2). exact: området kan afgøres sikkert ud fra kommune/ø.
// match(ctx) => true (sikkert), 'maybe' (kan gælde), false
const LOKALE=[
 {o:'Dragør, Tårnby, København, Hvidovre, Vallensbæk, Brøndby og Ishøj Kommuner',m:c=>['Dragør','Tårnby','København','Hvidovre','Vallensbæk','Brøndby','Ishøj'].includes(c.kommune),a:{soelvmaage:[['01.11','31.01']]}},
 {o:'Bornholms Kommune',m:c=>c.kommune==='Bornholm',a:{raev:null,agerhoene:[['01.10','31.10']],soelvmaage:[['01.11','31.01']]}},
 {o:'Greve, Solrød, Køge, Ringsted, Sorø, Slagelse, Næstved, Faxe, Stevns, Vordingborg, Guldborgsund og Lolland Kommuner',m:c=>['Greve','Solrød','Køge','Ringsted','Sorø','Slagelse','Næstved','Faxe','Stevns','Vordingborg','Guldborgsund','Lolland'].includes(c.kommune),a:{soelvmaage:[['01.11','31.01']]}},
 {o:'Vordingborg, Guldborgsund og Lolland Kommuner',m:c=>['Vordingborg','Guldborgsund','Lolland'].includes(c.kommune),a:{saedgaas:[['01.09','30.11']]}},
 {o:'Øen Sejerø',m:c=>c.oe==='Sejerø',a:{raabuk:[['16.05','15.06'],['01.12','31.01']],raa:[['01.12','31.01']],hare:[['01.11','15.12']],agerhoene:[['01.10','15.10']],fasanhoene:[['16.11','30.11']],fasanhane:[['01.11','31.01']]}},
 {o:'Øen Fejø',m:c=>c.oe==='Fejø',a:{hare:[['16.11','15.01']],fasanhoene:null,fasanhane:[['16.10','30.11']]}},
 {o:'Øen Femø',m:c=>c.oe==='Femø',a:{hare:[['01.11','15.12']],agerhoene:null,fasanhoene:[['01.11','02.11']],fasanhane:[['16.10','31.12']]}},
 {o:'Region Syddanmark undtagen Mandø',m:c=>c.region==='Syddanmark'&&c.oe!=='Mandø',a:{agerhoene:[['16.09','15.10']]}},
 {o:'Region Syddanmark vest for Lillebælt undtagen Als og Kegnæs',m:c=>SYD_JYL.includes(c.kommune)&&c.oe!=='Als'&&c.oe!=='Kegnæs',a:{hare:[['01.11','15.01']]}},
 {o:'Øen Lyø',m:c=>c.oe==='Lyø',a:{raabuk:[['01.10','15.10']],raa:[['01.10','15.10']]},note:'Råvildt'},
 {o:'Øen Strynø',m:c=>c.oe==='Strynø',a:{hare:null,fasanhoene:{tekst:'1. og 2. lørdag i november',f:d=>d.getDay()===6&&d.getMonth()===10&&d.getDate()<=14},fasanhane:{tekst:'1. og 2. lørdag i oktober og november samt alle lørdage i december',f:d=>d.getDay()===6&&((d.getMonth()===9||d.getMonth()===10)&&d.getDate()<=14||d.getMonth()===11)}}},
 {o:'Øen Ærø',m:c=>c.kommune==='Ærø',a:{raabuk:[['16.06','15.07'],['01.11','30.11']],raa:[['01.11','30.11']]}},
 {o:'Øen Als',m:c=>c.oe==='Als',a:{raabuk:[['16.05','15.07'],['01.11','31.12']],raa:[['01.11','31.12']],hare:[['01.11','15.12']],fasanhoene:[['01.11','31.12']],fasanhane:[['01.11','31.12']],skovsneppe:[['01.11','31.12']]}},
 {o:'Halvøen Kegnæs',m:c=>c.oe==='Kegnæs',a:{raabuk:[['01.12','07.12']],raa:[['01.12','07.12']],hare:[['01.11','15.12']],fasanhoene:[['01.11','31.12']],fasanhane:[['01.11','31.12']],skovsneppe:[['01.11','31.12']]}},
 {o:'Øen Mandø',m:c=>c.oe==='Mandø',a:{raabuk:null,raa:null,agerhoene:null}},
 {o:'Region Midtjylland undtagen Endelave',m:c=>c.region==='Midtjylland'&&c.oe!=='Endelave',a:{hare:[['01.11','15.01']],agerhoene:[['16.09','15.10']]}},
 {o:'Øen Endelave',m:c=>c.oe==='Endelave',a:{raabuk:[['01.10','08.10']],raa:[['01.10','08.10']],hare:null,agerhoene:null}},
 {o:'Region Nordjylland',m:c=>c.region==='Nordjylland',a:{hare:[['01.11','15.01']],agerhoene:[['16.09','15.10']]}}
];

// Hjortevildt-zoner (bilag 3 og 4). Grænserne følger veje og vandløb, så appen kan kun
// afgøre zonen sikkert, når hele kommunen ligger i zonen (ex). Ellers vises den som "kan gælde" (pa).
const z=(o,ex,pa,a,extra)=>Object.assign({o,ex,pa,a},extra||{});
const KRONZ=[
 z('Region Hovedstaden (ikke Bornholm) og Sjælland mellem Roskilde og Hovedstaden nord for motorvej 21 (bilag 5)',REGIONER.Hovedstaden.filter(k=>k!=='Bornholm'),['Roskilde'],{kronhjort:{p:[['16.10','30.11']],t:'Kun kronhjort med mindst 6 sprosser på min. 2 cm på den ene stang. Øvrige kronhjorte undtagen spidshjort: ingen jagttid.'}}),
 z('Region Sjælland undtagen Møn, Lolland, Falster og området nord for motorvej 21 ved Roskilde (bilag 6)',['Faxe','Greve','Holbæk','Kalundborg','Køge','Lejre','Næstved','Odsherred','Ringsted','Slagelse','Solrød','Sorø','Stevns'],['Roskilde','Vordingborg'],{kronhjort:[['01.10','15.11']],kronspids:[['01.10','31.01']],kronkalv:[['01.10','31.01']]},{skip:c=>c.oe==='Møn'}),
 z('Jylland nord for E20 – Esbjerg, Varde, Billund, Vejle-sydvest, Ringkøbing-Skjern-syd (bilag 7)',['Varde'],['Esbjerg','Billund','Vejen','Kolding','Fredericia','Vejle','Ringkøbing-Skjern','Herning'],{kronhjort:[['01.09','15.09'],['16.10','15.12']]}),
 z('Jylland syd for E20 samt Als, Rømø og Mandø (bilag 8)',['Tønder','Aabenraa','Sønderborg','Haderslev'],['Esbjerg','Vejen','Kolding'],{kronhjort:[['01.09','15.09'],['16.10','31.12']],kronkalv:[['01.09','31.01']]},{force:c=>c.oe==='Mandø'||c.oe==='Rømø'}),
 z('Øen Fanø',['Fanø'],[],{kronhjort:{t:'2. hele weekend i december og 2. hele weekend i januar',f:fanoe},kronspids:{t:'2. hele weekend i december og 2. hele weekend i januar',f:fanoe},kronhind:{t:'2. hele weekend i december og 2. hele weekend i januar',f:fanoe},kronkalv:{t:'2. hele weekend i december og 2. hele weekend i januar',f:fanoe}}),
 z('Midt- og Østjylland syd for rute 26 / nord for Vejle Å (bilag 9)',['Skanderborg','Odder','Horsens','Hedensted','Silkeborg'],['Aarhus','Vejle','Ikast-Brande','Herning','Viborg','Favrskov','Randers'],{kronkalv:{p:[['01.09','29.02']],t:'Fra 1 time før solopgang til solnedgang 1. sep. – januar.'},kronhind:{p:[['01.10','31.01']],t:'Fra 1 time før solopgang til solnedgang 16. okt. – januar.'},kronhjort:{p:[['16.09','30.09'],['16.10','31.12']],t:'Kun kronhjort med mindst 5 sprosser på min. 2 cm på den ene stang. Øvrige kronhjorte (undtagen spidshjort): ingen jagttid.'}}),
 z('Djursland: Syddjurs, Norddjurs og dele af Randers, Favrskov og Aarhus (bilag 10)',['Syddjurs','Norddjurs'],['Randers','Favrskov','Aarhus'],{kronkalv:{p:[['01.09','29.02']],t:'1 t før solopgang til 1 t efter solnedgang i september; ½ t før/efter i december og januar.'},kronspids:{p:[['01.09','31.01']],t:'1 t før solopgang til 1 t efter solnedgang i september; ½ t før/efter i december og januar.'},kronhind:{p:[['01.10','31.01']],t:'½ t før solopgang til ½ t efter solnedgang i december og januar.'},kronhjort:[['01.10','30.11']]}),
 z('Vestjylland: Lemvig, Struer, Holstebro, Skive og dele af Viborg, Herning og Ringkøbing-Skjern (bilag 11)',['Lemvig','Struer','Holstebro','Skive'],['Viborg','Herning','Ringkøbing-Skjern'],{kronkalv:{p:[['01.09','29.02']],t:'Fra ½ t før solopgang til solnedgang 16. dec. – januar.'},kronspids:[['01.09','15.09'],['16.10','31.01']],kronhjort:[['01.09','15.09'],['16.10','15.12']],kronhind:{p:[['01.10','31.01']],t:'Fra ½ t før solopgang til solnedgang 16. dec. – januar.'}}),
 z('Nord for Limfjorden og øst for E39 (bilag 12)',['Frederikshavn','Læsø'],['Hjørring','Brønderslev','Aalborg'],{kronhjort:{p:[['01.11','31.12']],t:'Kun med mindst 5 sprosser på min. 2 cm på den ene stang. Øvrige kronhjorte: ingen jagttid.'},kronspids:[['01.11','31.12']],kronhind:[['01.11','31.01']],kronkalv:[['01.09','31.01']]}),
 z('Nord for Limfjorden og vest for E39 inkl. Mors (bilag 13)',['Thisted','Morsø','Jammerbugt'],['Hjørring','Brønderslev','Aalborg'],{kronhjort:{p:[['16.10','31.12']],t:'Kun med mindst 5 sprosser på min. 2 cm på den ene stang. Øvrige kronhjorte: ingen jagttid.'},kronspids:[['16.10','31.01']],kronkalv:[['01.09','31.01']]}),
 z('Dele af Aalborg, Rebild og Vesthimmerland syd for Limfjorden (bilag 14)',[],['Aalborg','Rebild','Vesthimmerland'],{kronhjort:[['01.12','15.12']],kronspids:[['01.11','15.12']],kronhind:[['01.11','31.12']],kronkalv:[['01.11','31.12']]}),
 z('Vest for Randers Fjord, nord for Gudenåen, syd og øst for Limfjorden (bilag 15)',['Mariagerfjord'],['Randers','Viborg','Rebild','Vesthimmerland','Aalborg','Favrskov'],{kronhjort:[['16.09','30.09'],['16.10','31.12']]})
];
const DAAZ=[
 z('Bornholms Kommune',['Bornholm'],[],{daahjort:null,daa:{p:[['01.01','31.01']],t:'Kun dåkalv 01.01–31.01. Då og dåhjort: ingen jagttid.'}}),
 z('Fredericia, Varde, Billund og dele af Esbjerg, Vejen, Kolding og Vejle nord for E20 (bilag 16)',['Fredericia','Varde','Billund'],['Esbjerg','Vejen','Kolding','Vejle'],{daahjort:{p:[['01.12','31.01']],t:'Dåspidshjort 01.12–31.01. Dåhjort større end spidshjort 01.12–15.12.'}},{skip:c=>c.kommune==='Fanø'}),
 z('Tønder og Esbjerg syd for E20 (bilag 17)',['Tønder'],['Esbjerg'],{daahjort:null,daa:{p:null,t:'Då og dåhjort: ingen jagttid.'}}),
 z('Aabenraa, Sønderborg, Haderslev og dele af Kolding, Vejen, Fredericia syd for E20 (bilag 18)',['Aabenraa','Sønderborg','Haderslev'],['Kolding','Vejen','Fredericia'],{daahjort:{p:[['01.11','31.01']],t:'Dåspidshjort 01.11–31.01. Dåhjort større end spidshjort 01.12–31.12.'}}),
 z('Fyn undtagen Langeland, Tåsinge og Ærø',['Odense','Assens','Faaborg-Midtfyn','Nyborg','Kerteminde','Nordfyns','Middelfart'],['Svendborg'],{daahjort:{p:[['01.10','31.01']],t:'Dåspidshjort 01.10–31.01. Dåhjort større end spidshjort 01.10–31.10 og 16.12–31.12.'}},{skip:c=>c.oe==='Tåsinge'}),
 z('Øen Langeland',['Langeland'],[],{daahjort:[['01.12','31.12']]}),
 z('Øen Tåsinge',[],[],{daahjort:[['01.01','31.01']]},{force:c=>c.oe==='Tåsinge'}),
 z('Øen Ærø',['Ærø'],[],{daahjort:{p:[['01.01','31.01']],t:'Kun dåspidshjort 01.01–31.01. Dåhjort større end spidshjort: ingen jagttid.'},daa:{p:[['01.12','31.01']],t:'Dåkalv 01.12–31.01. Då 01.01–31.01.'}}),
 z('Ikast-Brande, Herning, Holstebro, Struer og Lemvig (bilag 19)',['Ikast-Brande','Herning','Holstebro','Struer','Lemvig'],[],{daahjort:{p:[['01.12','31.12'],['01.01','15.01']],t:'Dåspidshjort 01.12–31.12. Dåhjort større end spidshjort 01.01–15.01.'}}),
 z('Ringkøbing-Skjern Kommune (bilag 20)',['Ringkøbing-Skjern'],[],{daahjort:[['01.12','31.12']]}),
 z('Øst for E39 mellem Hirtshals og rute 585, nord for rute 585 (bilag 21)',[],['Hjørring','Frederikshavn'],{daa:[['16.10','31.01']],daahjort:{p:[['16.11','31.01']],t:'Dåspidshjort 16.11–31.01. Dåhjort større end spidshjort 01.12–15.01.'}}),
 z('Nord for Limfjorden, øst for E45 Aalborg–Frederikshavn (bilag 22)',[],['Aalborg','Brønderslev','Frederikshavn'],{daahjort:{p:[['01.12','31.12']],t:'Kun dåspidshjort 01.12–31.12. Dåhjort større end spidshjort: ingen jagttid.'},daa:[['01.12','31.01']]}),
 z('Nord for Limfjorden og vest for E39 inkl. Mors (bilag 23)',['Thisted','Morsø','Jammerbugt'],['Hjørring','Brønderslev','Aalborg'],{daa:[['16.10','31.01']],daahjort:{p:[['16.11','31.01']],t:'Dåspidshjort 16.11–31.01. Dåhjort større end spidshjort 16.12–31.12.'}}),
 z('Dele af Aalborg, Rebild og Vesthimmerland syd for Limfjorden (bilag 24)',[],['Aalborg','Rebild','Vesthimmerland'],{daa:[['01.11','31.12']],daahjort:{p:[['01.12','22.12']],t:'Dåspidshjort 01.12–15.12. Dåhjort større end spidshjort 16.12–22.12.'}}),
 z('Vest for Randers Fjord, nord for Gudenåen, syd og øst for Limfjorden (bilag 25)',['Mariagerfjord'],['Randers','Viborg','Rebild','Vesthimmerland','Aalborg','Favrskov'],{daahjort:{p:[['16.09','31.01']],t:'Dåspidshjort 01.10–31.01. Dåhjort større end spidshjort 16.09–15.10 og 01.12–31.12.'}}),
 z('Mellem E45 og E39 syd for rute 585 (bilag 26)',[],['Hjørring','Brønderslev','Frederikshavn'],{daa:[['16.10','31.01']],daahjort:{p:[['01.12','15.01']],t:'Dåspidshjort 01.12–15.01. Dåhjort større end spidshjort 16.12–31.12.'}}),
 z('Midt- og Østjylland syd for rute 26 / nord for Vejle Å (bilag 27)',['Skanderborg','Odder','Horsens','Hedensted','Silkeborg'],['Aarhus','Vejle','Viborg','Favrskov','Randers'],{daahjort:{p:[['16.10','31.01']],t:'Dåspidshjort 16.10–31.01. Dåhjort større end spidshjort 16.10–31.10 og 01.12–15.01.'}}),
 z('Lolland, Guldborgsund samt Farø, Bogø, Møn og Nyord (bilag 28)',['Lolland','Guldborgsund'],[],{daahjort:{p:[['01.10','31.01']],t:'Dåspidshjort 01.10–31.01. Dåhjort større end spidshjort 01.12–31.12.'}},{force:c=>c.oe==='Møn'}),
 z('Øen Læsø',['Læsø'],[],{daa:[['01.12','31.01']],daahjort:{p:[['01.12','31.12']],t:'Kun dåspidshjort 01.12–31.12. Dåhjort større end spidshjort: ingen jagttid.'}})
];

function fanoe(d){ // 2. hele weekend (lør+søn) i december og januar
  const m=d.getMonth(); if(m!==11&&m!==0) return false;
  let sat=null,cnt=0;
  for(let i=1;i<=31;i++){const x=new Date(d.getFullYear(),m,i); if(x.getMonth()!==m)break; if(x.getDay()===6&&i+1<=new Date(d.getFullYear(),m+1,0).getDate()){cnt++; if(cnt===2){sat=i;break;}}}
  return sat&&(d.getDate()===sat||d.getDate()===sat+1);
}

window.JT={REGIONER,ARTER,LOKALE,KRONZ,DAAZ,KILDE:'Bekendtgørelse nr. 470 af 17. maj 2024 om jagttid (gældende fra 1. juli 2024)',KILDEURL:'https://www.retsinformation.dk/eli/lta/2024/470',NY:'En ny jagttidsbekendtgørelse er sendt i høring og ventes at gælde fra 1. februar 2027. Tjek altid de gældende regler.'};
})();
