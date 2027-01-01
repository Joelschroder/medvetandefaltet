import { CARDS } from './answers/cards.js'
import { CARDS as THINKERS } from './thinkers/cards.js'
import { CARDS as LAB } from './lab/cards.js'
import { CARDS as PLACES } from './dimensions/cards.js'

// The deeper level. Cards per step: k = kind, h = heading, q = quote (translated), by = who, t = text, s = sources, f = form to show meanwhile.
// Figures and quotes were checked against search extracts of the linked sources, not the full pages. Quotes are our own translations.
// Experiences are told as experiences, never as proof.
export const KIND = {
  tanke: ['Tanken', '#f3f1ec'],
  rost: ['Röst', '#ffd3a1'],
  forskning: ['Forskning', '#9ecbff'],
  upplevelse: ['Upplevelse', '#f2b3e4'],
  kritik: ['Kritik', '#a9e0c0']
}
export const PLURAL = { rost: 'Röster', forskning: 'Forskning', upplevelse: 'Upplevelser', kritik: 'Kritik' }

const link = ([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`
export const cardHtml = (d, j) => `<div class="card" data-j="${j}" style="--k:${KIND[d.k][1]}"><b>${KIND[d.k][0]}</b>${d.h ? `<h3>${d.h}</h3>` : ''}${d.q ? `<blockquote>”${d.q}”</blockquote><cite>${d.by}</cite>` : ''}${d.t ? `<p${d.q ? ' class="n"' : ''}>${d.t}</p>` : ''}${d.s ? `<div class="src">${d.s.map(link).join('')}</div>` : ''}</div>`

export const DEPTH = {
  faltet: [
    { k: 'tanke', t: 'Vi brukar tänka att hjärnan skapar medvetandet. Den här resan prövar det omvända: medvetandet finns först, och allt annat är rörelser i det. Havet du ser är en bild av det.' },
    { k: 'rost', q: 'Jag betraktar medvetandet som grundläggande. Jag betraktar materien som härledd ur medvetandet.', by: 'Max Planck, fysiker, 1931', s: [['Wikiquote', 'https://en.wikiquote.org/wiki/Max_Planck']] },
    { k: 'rost', q: 'Medvetandet är Brahman.', by: 'Aitareya-upanishaden, Indien', t: 'Brahman är det som allt kommer ur. Tanken är över två tusen år gammal.', s: [['Wikipedia', 'https://en.wikipedia.org/wiki/Prajnanam_Brahma']] },
    { k: 'rost', h: 'Virvlar i samma ström', t: 'Filosofen Bernardo Kastrup menar att det bara finns ett enda medvetande. Du och jag är som virvlar i en ström: tydligt avgränsade, men gjorda av samma vatten.', s: [['Bernardo Kastrup', 'https://www.bernardokastrup.com/2014/07/ripples-and-whirlpools.html']] },
    { k: 'upplevelse', h: 'Varannan har känt något', t: 'I en stor amerikansk undersökning sa 49 procent att de haft en religiös eller mystisk upplevelse: ett ögonblick av plötslig insikt eller uppvaknande.', s: [['Pew Research, 2009', 'https://www.pewresearch.org/short-reads/2009/12/29/mystical-experiences/']] },
    { k: 'kritik', h: 'Behövs det?', t: 'Fysikern Sean Carroll menar att vi redan känner lagarna för materien i din hjärna mycket exakt. Om medvetandet fanns i grunden måste det antingen ändra lagarna eller sakna verkan. Inget av det övertygar honom.', s: [['Carroll, 2021', 'https://philsci-archive.pitt.edu/19311']] }
  ],
  mojligheten: [
    { k: 'tanke', t: 'Innan något har hänt finns det bara som möjligheter. Molnet du ser är allt som skulle kunna bli.' },
    { k: 'rost', q: 'De bildar en värld av möjligheter, snarare än en värld av ting eller fakta.', by: 'Werner Heisenberg, fysiker, 1958', t: 'Så skrev han om materiens minsta delar.', s: [['Physics and Philosophy', 'https://bard.edu/library/pdfs/archives/2024/12/Heisenberg-PhysicsandPhilosophy.pdf']] },
    { k: 'forskning', h: 'Fält överallt', t: 'I dagens fysik är partiklar krusningar i fält som fyller hela rymden. Varje elektron är en liten krusning i ett och samma elektronfält, tunt utspritt genom allt.', s: [['David Tong, Cambridge', 'https://www.damtp.cam.ac.uk/user/dt281/whatisqft.html']] },
    { k: 'upplevelse', h: 'Skalbaggen på rutan', t: 'En patient berättade för Carl Jung om en dröm med en guldskarabé. Just då knackade det på fönstret. Där satt en guldglänsande skalbagge. Jung kallade det synkronicitet: händelser som hör ihop utan att den ena orsakar den andra.', s: [['Wikipedia', 'https://en.wikipedia.org/wiki/Synchronicity']] },
    { k: 'kritik', h: 'De stora talens lag', t: 'Statistikerna Persi Diaconis och Frederick Mosteller påpekar att även mycket osannolika saker händer, om tillfällena är tillräckligt många. Vi minns träffarna och glömmer resten.', s: [['Diaconis och Mosteller, 1989', 'https://www.stat.berkeley.edu/users/aldous/157/Papers/diaconis_mosteller.pdf']] }
  ],
  blicken: [
    { k: 'tanke', t: 'Skicka partiklar genom två springor. När ingenting avslöjar vilken väg de tar bildar de ett vågmönster. När vägen mäts försvinner mönstret, och de landar i två högar.' },
    { k: 'rost', q: 'Inget elementärt fenomen är ett fenomen förrän det är ett registrerat fenomen.', by: 'John Wheeler, fysiker', t: 'Han föreslog att universum är deltagande: att iakttagelser är med och formar det.', s: [['Law without law', 'https://gwern.net/doc/science/physics/1983-wheeler.pdf']] },
    { k: 'forskning', h: 'Större och större', t: 'År 2026 visade forskare i Wien att även klumpar av runt 7 000 natriumatomer kan vara utspridda som vågor, på flera platser samtidigt.', s: [['Physics World', 'https://physicsworld.com/a/schrodinger-cat-state-sets-new-size-record/']] },
    { k: 'forskning', h: 'Kan tanken röra ljuset?', t: 'Dean Radin lät människor rikta sin uppmärksamhet mot en dubbelspalt och rapporterade små förändringar i mönstret. När en annan grupp granskade metoden fick de utslag även utan deltagare. Radin bestrider deras slutsats.', s: [['Granskningen', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6714546'], ['Radins svar', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7174750']] },
    { k: 'kritik', h: 'Det räcker med en mätare', t: 'I fysiken betyder observera att något lämnar spår. En detektor räcker, även om ingen tittar på den. Nobelpristagaren Eugene Wigner trodde länge att medvetandet spelade in, men ändrade sig.', s: [['Om observatören', 'https://plus.maths.org/it-bit'], ['Om Wigner', 'https://en.wikipedia.org/wiki/Consciousness_causes_collapse']] }
  ],
  atomen: [
    { k: 'tanke', t: 'En atom är mest ett moln av platser där elektronen skulle kunna vara. Här tätnar molnet när du riktar din uppmärksamhet mot det, och något bestämt träder fram.' },
    { k: 'forskning', h: 'Ett porträtt av väte', t: 'År 2013 lyckades forskare avbilda vågmönstret hos elektronen i en väteatom. Ringarna de såg var de som ekvationerna förutsäger.', s: [['Physical Review Letters', 'https://link.aps.org/doi/10.1103/PhysRevLett.110.213001']] },
    { k: 'rost', q: 'Det finns inga partiklar, det finns bara fält.', by: 'Art Hobson, fysiker', t: 'Så heter hans artikel om vad kvantfysiken egentligen säger.', s: [['arXiv', 'https://arxiv.org/abs/1204.4616']] },
    { k: 'rost', h: 'Kvanter i hjärnan', t: 'Roger Penrose och Stuart Hameroff föreslår att medvetandet hänger ihop med kvantprocesser i cellernas minsta rör. År 2024 tog det råttor i snitt 69 sekunder längre att somna av narkos när rören hade stabiliserats.', s: [['eNeuro, 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11363512/']] },
    { k: 'kritik', h: 'För kort för en tanke', t: 'Fysikern Max Tegmark räknade ut att kvanttillstånd i hjärnan faller sönder på mindre än en biljondels sekund. Hameroff och hans kollegor räknar annorlunda och får längre tider.', s: [['Tegmark, 2000', 'https://arxiv.org/abs/quant-ph/9907009'], ['Svaret', 'https://arxiv.org/abs/quant-ph/0005025']] }
  ],
  materien: [
    { k: 'tanke', t: 'En sten känns hård. Ändå är det krafter mellan fält du känner, inte små kulor som ligger tätt. Det fasta är ett mönster som håller sig stilla.' },
    { k: 'forskning', h: 'Var kommer tyngden ifrån?', t: 'Bara runt nio procent av protonens massa kommer från kvarkarnas egen massa. Resten är rörelse och fält. Du väger alltså mest energi.', s: [['Science News', 'https://www.sciencenews.org/article/proton-mass-quarks-calculation']] },
    { k: 'rost', q: 'Att vara är att bli uppfattad.', by: 'George Berkeley, filosof, 1710', t: 'Han menade att tingen bara finns i ett medvetande som uppfattar dem, ytterst i Guds.', s: [['The Collector', 'https://www.thecollector.com/dr-johnson-objection-george-berkeley/']] },
    { k: 'rost', h: 'Världen som skrivbord', t: 'Kognitionsforskaren Donald Hoffman liknar det vi ser vid ikoner på en skärm. De hjälper oss att klara oss, men visar inte hur verkligheten ser ut därunder.', s: [['Scientific American', 'https://www.scientificamerican.com/article/did-humans-evolve-to-see-things-as-they-really-are/']] },
    { k: 'kritik', q: 'Så motbevisar jag det.', by: 'Samuel Johnson, författare', t: 'Det sa han om Berkeleys idé, och sparkade till en stor sten. Kritiker av Hoffman säger något liknande: den som ser fel på en giftorm lever inte länge. Andra svarar att även sparken var en upplevelse.', s: [['Philosophy Now', 'https://philosophynow.org/issues/165/I_refute_it_thus']] }
  ],
  livet: [
    { k: 'tanke', t: 'En cell har ingen hjärna, men den känner av sin omgivning och löser problem. Kanske börjar det inre livet mycket tidigare än vi har trott.', s: [['Scientific American', 'https://www.scientificamerican.com/article/brains-are-not-required-when-it-comes-to-thinking-and-solving-problems-simple-cells-can-do-it/']] },
    { k: 'forskning', h: 'Minnet utan huvud', f: 'dna', t: 'Plattmaskar fick lära sig att hitta mat på ett visst underlag. Sedan togs huvudet bort. När ett nytt hade vuxit ut räckte en kort påminnelse för att minnet skulle komma tillbaka.', s: [['Tufts University, 2013', 'https://now.tufts.edu/2013/07/18/flatworms-lose-their-heads-not-their-memories']] },
    { k: 'forskning', h: 'Växten som vande sig', t: 'En mimosa fäller ihop bladen när den faller. Efter flera ofarliga fall slutade plantorna bry sig, och de mindes det nästan en månad senare.', s: [['National Geographic', 'https://www.nationalgeographic.com/science/article/can-a-plant-remember-this-one-seems-to-heres-the-evidence']] },
    { k: 'forskning', h: 'Fler som är vakna', t: 'År 2024 skrev forskare under en deklaration: det finns en realistisk möjlighet att alla ryggradsdjur har medvetna upplevelser, och även insekter, krabbor och bläckfiskar.', s: [['Quanta Magazine', 'https://www.quantamagazine.org/insects-and-other-animals-have-consciousness-experts-declare-20240419/']] },
    { k: 'kritik', h: 'Reagera är inte uppleva', t: 'Kritiker tror att mimosan kanske bara blev trött. Ett försök där ärtplantor verkade lära sig gick inte att upprepa. Att något reagerar och minns visar inte att det känns som något.', s: [['Wikipedia', 'https://en.wikipedia.org/wiki/Plant_cognition']] }
  ],
  varlden: [
    { k: 'tanke', t: 'Blått, varmt och högt finns bara för någon som upplever det. Utan en betraktare är jorden vågor och rörelse. Med en betraktare blir den en värld.' },
    { k: 'upplevelse', q: 'Du får omedelbart ett globalt medvetande.', by: 'Edgar Mitchell, astronaut, Apollo 14', t: 'På väg hem från månen fick han en stark känsla av att allt hör ihop. Resten av livet ägnade han åt att utforska medvetandet.', s: [['Harvard', 'https://cswr.hds.harvard.edu/news/2025/12/16/edgar-mitchells-ecstasy-unity'], ['Citatet', 'https://www.hinduismtoday.com/magazine/consciousness-edgar-mitchells-samadhi-in-deep-space/']] },
    { k: 'forskning', h: 'Överblickseffekten', t: 'Många astronauter beskriver samma sak när de ser jorden utifrån: en förundran som gör dem till en del av något större. Psykologer kallar det en självöverskridande upplevelse.', s: [['University of Pennsylvania', 'https://penntoday.upenn.edu/news/penn-psychologists-study-intense-awe-astronauts-feel-viewing-earth-space']] },
    { k: 'forskning', h: 'Mindre jag, större vi', t: 'I flera studier fick förundran människor att känna sig mindre, och samtidigt mer delaktiga med andra. Några av dem tillfrågades vid en utsiktsplats i Yosemite.', s: [['Greater Good, Berkeley', 'https://greatergood.berkeley.edu/article/item/how_awe_brings_people_together']] },
    { k: 'kritik', h: 'En känsla är ingen karta', t: 'Att enhet känns starkt och sant säger mycket om oss. Det säger inte säkert något om hur universum är byggt. Den invändningen gäller de flesta upplevelser du möter här.' }
  ],
  betraktaren: [
    { k: 'tanke', t: 'Du kan se en blomma, en tanke, en känsla. Men den som ser kan du aldrig få syn på. Det är det närmaste som finns, och det svåraste att förklara.' },
    { k: 'rost', q: 'Varför skulle fysiska processer ge upphov till ett rikt inre liv över huvud taget?', by: 'David Chalmers, filosof, 1995', t: 'Han kallade det medvetandets svåra problem. Det är fortfarande olöst.', s: [['Facing up to the problem', 'https://consc.net/papers/facing.html']] },
    { k: 'rost', q: 'Medvetandet upplevs aldrig i plural, bara i singular.', by: 'Erwin Schrödinger, fysiker, 1956', s: [['The Marginalian', 'https://www.themarginalian.org/2022/02/23/schrodinger-mind-and-matter/']] },
    { k: 'forskning', h: 'Två teorier, inget svar', t: '256 personer fick sin hjärnaktivitet mätt för att pröva två ledande teorier om medvetandet mot varandra. Resultatet från 2025 utmanade båda.', s: [['Nature, 2025', 'https://pubmed.ncbi.nlm.nih.gov/40307561/']] },
    { k: 'kritik', q: 'Vi hallucinerar hela tiden. När vi är överens om våra hallucinationer kallar vi det verklighet.', by: 'Anil Seth, hjärnforskare, 2017', t: 'Han söker förklaringen i hjärnan och kroppen, som gissar sig fram till både världen och jaget.', s: [['TED', 'https://www.ted.com/talks/anil_seth_your_brain_hallucinates_your_conscious_reality']] }
  ],
  du: [
    { k: 'tanke', t: 'Tänk dig att fältet samlar sig i en punkt och tittar ut. Den punkten kallar du jag. Du är en plats där helheten blir medveten om sig själv.' },
    { k: 'rost', q: 'Det är du.', by: 'Chandogya-upanishaden, Indien', t: 'Tat tvam asi. En far visar sin son att det innersta i honom är detsamma som det innersta i allt.', s: [['Wikipedia', 'https://en.wikipedia.org/wiki/Mahavakya']] },
    { k: 'upplevelse', h: 'När gränsen försvinner', t: '36 personer fick psilocybin under noga ordnade former. Fjorton månader senare räknade 67 procent det till de fem mest andliga upplevelserna i sitt liv.', s: [['Johns Hopkins, 2008', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3050654']] },
    { k: 'forskning', h: 'Hjärnor som tränat stillhet', t: 'Buddhister med lång vana av meditation kunde själva framkalla ovanligt starka och samstämda gammavågor. Deras hjärnor skilde sig även i vila.', s: [['PNAS, 2004', 'https://pubmed.ncbi.nlm.nih.gov/15534199/']] },
    { k: 'rost', q: 'Ingen beskrivning av universum kan vara slutgiltig om den bortser från dessa andra former av medvetande.', by: 'William James, psykolog, 1902', s: [['The Harvard Crimson', 'https://thecrimson.com/article/1963/5/14/william-james-and-religious-experience-pbthe']] },
    { k: 'kritik', h: 'Nätverket som tappar takten', t: 'Under psilocybin rubbas hjärnans nätverk, mest det som tros skapa känslan av ett jag. När den känslan löses upp kan allt upplevas som ett. Det går att förklara utan att allt verkligen är ett.', s: [['Nature, 2024', 'https://source.washu.edu/2024/07/psilocybin-generates-psychedelic-experience-by-disrupting-brain-network/']] }
  ],
  vaven: [
    { k: 'tanke', t: 'Galaxer hänger ihop i trådar. Det gör nervceller också. Kanske är vi inte skilda delar som råkar mötas, utan knutar i samma väv.' },
    { k: 'forskning', h: 'Nästan samma nät', t: 'En astrofysiker och en neurokirurg jämförde universums nät med hjärnans. Trots den enorma skillnaden i storlek liknade mönstren varandra på flera mätbara sätt.', s: [['Vazza och Feletti, 2020', 'https://doi.org/10.3389/fphy.2020.525731']] },
    { k: 'upplevelse', h: 'Branden i Stockholm', t: 'Sommaren 1759 satt Emanuel Swedenborg på middag i Göteborg. Han blev blek och sa att det brann i Stockholm, runt 40 mil bort. Två dagar senare kom budet, och det stämde. Berättelsen är känd genom Immanuel Kant.', s: [['Wikipedia', 'https://en.wikipedia.org/wiki/Great_Stockholm_Fire_of_1759']] },
    { k: 'forskning', h: 'När världen håller andan', t: 'Ett nätverk av slumpgeneratorer runt jorden har följts i många år. Projektets forskare rapporterade avvikelser när miljoner människor upplevde samma sak, som den 11 september 2001.', s: [['Global Consciousness Project', 'https://noosphere.princeton.edu/papers/jseNelson.pdf']] },
    { k: 'forskning', h: 'Över 750 studier', t: 'Psykologen Etzel Cardeña i Lund gick igenom forskningen om telepati och liknande. Effekterna var små, men enligt honom lika väl belagda som mycket annat i psykologin.', s: [['American Psychologist, 2018', 'https://lup.lub.lu.se/record/b4a3df6b-cd78-4df7-a759-7bc7502d74f3']] },
    { k: 'kritik', h: 'Omöjligt eller obevisat?', t: 'Reber och Alcock svarade att telepati strider mot fysiken, så felet måste finnas i studierna. En egen analys av data från den 11 september visade bara slump. Och Kants brev om branden har fel årtal.', s: [['The Psychologist', 'https://bps.org.uk/psychologist/will-debate-about-psi-ever-be-settled'], ['Om 11 september', 'https://en.wikipedia.org/wiki/Global_Consciousness_Project'], ['Om brevet', 'https://runeberg.org/tafeldoces/1877/0660.html']] }
  ],
  gransen: [
    { k: 'tanke', t: 'Människor som varit nära döden berättar ofta om samma saker: en tunnel, ett ljus, en djup frid och en känsla av att höra ihop med allt.' },
    { k: 'forskning', h: 'Nästan var femte', t: '344 hjärtpatienter i Nederländerna återupplivades. 62 av dem, 18 procent, berättade om en nära döden-upplevelse. Den hade inget samband med hur länge hjärtat stått stilla eller med medicinerna.', s: [['The Lancet, 2001', 'https://www.eurekalert.org/news-releases/846196']] },
    { k: 'upplevelse', h: 'Operationen', t: 'År 1991 kyldes Pam Reynolds ner och hjärnan tömdes på blod under en operation. Efteråt berättade hon hur hon sett det hela utifrån. Hon beskrev sågen: den liknade en elektrisk tandborste.', s: [['NPR', 'https://www.npr.org/2009/05/22/104397005/decoding-the-mystery-of-near-death-experiences']] },
    { k: 'upplevelse', q: 'Det var som om jag befann mig högt uppe i rymden.', by: 'Carl Jung, psykiater', t: 'Efter en hjärtattack 1944 såg han jorden långt under sig, i ett blått och silvrigt ljus. Han återvände motvilligt.', s: [['Ur hans självbiografi', 'https://carljungdepthpsychologysite.blog/2020/06/07/vision-in-1944/']] },
    { k: 'forskning', h: 'En timme senare', t: 'I en studie med 567 hjärtstopp intervjuades 28 överlevande. 11 hade minnen från tiden. Hos en del patienter syntes nästan normal hjärnaktivitet upp till en timme in i återupplivningen.', s: [['Resuscitation, 2023', 'https://www.elsevier.com/about/press-releases/new-evidence-indicates-patients-recall-death-experiences-after-cardiac']] },
    { k: 'upplevelse', h: 'Klarheten före slutet', t: 'Ibland blir svårt dementa plötsligt klara en stund före döden. De känner igen sina barn och pratar som förr. Ingen vet hur det går till.', s: [['Batthyány och Greyson', 'https://med.virginia.edu/perceptual-studies/wp-content/uploads/sites/360/2021/04/terminal-lucidity-PC.pdf'], ['Scientific American', 'https://www.scientificamerican.com/article/awakenings-in-advanced-dementia-patients-hint-at-untapped-brain-reserves/']] },
    { k: 'kritik', h: 'Hjärnan i nödläge', t: 'När syret tar slut kan hjärnan svämmas över av signalämnen. Forskare i Liège tror att det kan ge ljuset, lugnet och närvaron. Modellen är ännu inte prövad.', s: [['Scientific American', 'https://www.scientificamerican.com/article/are-near-death-experiences-the-brains-attempt-to-survive-lethal-threats/']] },
    { k: 'kritik', h: 'Ingen såg bilderna', t: 'I studien från 2023 visade forskarna gömda bilder under återupplivningen. Ingen av de intervjuade kunde berätta om dem. Och en narkosläkare tror att Pam Reynolds hörde det hon beskrev. Det är varken bevisat eller motbevisat.', s: [['Om studien', 'https://psi-encyclopedia.spr.ac.uk/articles/aware-nde-study'], ['Om Reynolds', 'https://en.wikipedia.org/wiki/Pam_Reynolds_case']] }
  ],
  aterkomsten: [
    { k: 'tanke', t: 'Alla former du har mött kommer och går, en efter en. Fältet är kvar hela tiden. Det du är gjord av har varit med från början.' },
    { k: 'forskning', h: 'Du är gammal', t: 'Nästan allt väte i din kropp är från universums början. Kolet och syret bildades inuti stjärnor. Atomerna har varit mycket annat innan de blev du.', s: [['NASA', 'https://science.nasa.gov/image-article/apod-2016-january-25-where-your-elements-came-from/']] },
    { k: 'rost', h: 'Vågen och vattnet', t: 'Zenmästaren Thich Nhat Hanh liknade oss vid vågor. En våg kan vara rädd för att ta slut. När den förstår att den är vatten släpper rädslan.', s: [['Tricycle', 'https://tricycle.org/magazine/thich-nhat-hanh-nirvana/']] },
    { k: 'rost', q: 'En sorts optisk villa i medvetandet.', by: 'Albert Einstein, 1950', t: 'Så beskrev han känslan av att vara skild från allt annat, i ett brev till en far som hade förlorat sin son.', s: [['Brevet', 'https://sinaiandsynapses.org/content/cosmic-consolation-wrinkles-time/']] },
    { k: 'upplevelse', h: 'Barn som minns', t: 'Vid University of Virginia har forskare samlat över 2 500 fall där små barn berättar om ett tidigare liv. I många av dem hittade man en avliden person som berättelsen stämde in på.', s: [['University of Virginia', 'https://med.virginia.edu/clinical/psychiatry-neurobehavioral-sciences/perceptual-studies/our-research/children-who-report-memories-of-previous-lives']] },
    { k: 'kritik', h: 'Minnen som växer', t: 'Filosofen Michael Sudduth granskade ett av de mest kända fallen och fann att berättelsen ändrats med tiden. Forskaren Jim Tucker försvarar det. Och att atomerna finns kvar betyder inte att upplevelsen gör det.', s: [['Granskningen', 'https://michaelsudduth.com/sudduth-leininger-case-jse-paper/'], ['Tuckers svar', 'https://journalofscientificexploration.org/index.php/jse/article/view/2487']] }
  ],
  ...CARDS, // the twelve answers
  ...THINKERS, // the twenty four thinkers and their conversation
  ...LAB, // the field and you
  ...PLACES // the places by the nine crossroads, and the last star
}
