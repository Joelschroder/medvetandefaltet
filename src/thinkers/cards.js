// The cards of the thinkers. Same form and same rules as the others: checked against search extracts, quotes are our own translations,
// and where the wording could not be confirmed there is a retelling without quotation marks.
// First the image and what they meant by it, then their own words, then something about the person or the threads to the others.
export const CARDS = {
  cajal: [
    { k: 'tanke', t: 'Santiago Ramón y Cajal såg i mikroskopet att hjärnan inte är ett enda nät. Den är byggd av skilda celler som nästan rör vid varandra. Han ritade dem för hand, som träd i en vinterträdgård.', s: [['McGovern Institute, MIT', 'https://mcgovern.mit.edu/2025/12/10/who-discovered-neurons/']] },
    { k: 'rost', q: 'Själens gåtfulla fjärilar, vars vingslag kanske en dag kan klargöra själslivets hemlighet.', by: 'Santiago Ramón y Cajal', t: 'Så skrev han om cellerna i hjärnbarken.', s: [['Oxford University Press', 'https://blog.oup.com/2013/11/cajal-butterflies-of-the-soul-cerebral-cortex/']] },
    { k: 'forskning', h: 'Ett pris, två svar', t: 'År 1906 delade han Nobelpriset med Camillo Golgi. Golgi hade hittat färgen som gjorde cellerna synliga, men trodde att allt var ett enda nät. Han höll sitt tal först och sa det. Sedan sa Cajal motsatsen.', s: [['Nobelpriset', 'https://www.nobelprize.org/prizes/medicine/1906/article/']] }
  ],
  dickinson: [
    { k: 'tanke', t: 'Ställ dem sida vid sida, skriver Emily Dickinson. Allt du vet om himlen finns ju i dig. Först sitter huvudet under himlen. Sedan är himlen i huvudet.' },
    { k: 'rost', q: 'Hjärnan är vidare än himlen, ty lägg dem sida vid sida: den ena rymmer den andra med lätthet, och dig bredvid.', by: 'Emily Dickinson, omkring 1863', s: [['Dikten', 'https://en.wikisource.org/wiki/Poems:_Third_Series/The_Brain']] },
    { k: 'rost', h: 'Lika tung som Gud', t: 'Dikten går vidare. Hjärnan är djupare än havet, för den suger upp det som en svamp. Och den väger lika mycket som Gud. Om de skiljer sig åt, skriver hon, är det som en stavelse skiljer sig från ett ljud.', s: [['Dikten', 'https://en.wikisource.org/wiki/Poems:_Third_Series/The_Brain']] }
  ],
  penrose: [
    { k: 'tanke', t: 'Roger Penrose hittade två bitar som kan täcka ett golv utan slut, men aldrig i jämn takt. Inget recept kan för alla sorters bitar avgöra om de täcker ett golv. Ändå kan vi förstå att just de här gör det.', s: [['Penrosemönster', 'https://en.wikipedia.org/wiki/Penrose_tiling'], ['Samtal med Penrose', 'https://plus.maths.org/content/roger-penrose-knight-tiles']] },
    { k: 'rost', h: 'Att förstå är inte att räkna', t: 'Kurt Gödel visade att varje tillräckligt rikt regelsystem har sanningar som det inte kan bevisa. Penrose menar att vi ändå kan se dem. Då gör hjärnan något som ingen dator gör. Många logiker och datavetare håller inte med.', s: [['Argumentet', 'https://en.wikipedia.org/wiki/Penrose%E2%80%93Lucas_argument'], ['Scott Aaronson', 'https://www.scottaaronson.com/democritus/lec10.5.html']] },
    { k: 'forskning', h: 'Förordet till Schrödinger', t: 'Penrose har skrivit förord till Schrödingers bok Vad är liv? Det är två fysiker som båda trodde att medvetandet säger något om världen som fysiken ännu inte har förstått.', s: [['Förordet', 'https://resolve.cambridge.org/core/books/abs/what-is-life/foreword/86B60313A9F97D46E711ED35CDFE57E4']] }
  ],
  bohm: [
    { k: 'tanke', t: 'Mellan två glascylindrar finns tjock glycerin och en droppe bläck. Vrid, och droppen dras ut till en tråd som till slut inte syns. Vrid tillbaka, och droppen kommer fram igen. Den var aldrig borta, bara invikt.', s: [['Religion Online', 'https://www.religion-online.org/article/the-implicate-order-a-new-order-for-physics/']] },
    { k: 'rost', h: 'Den invikta ordningen', t: 'David Bohm trodde att hela världen är sådan. Det vi ser är utvikt för en stund. Under det finns en ordning där allt ligger invikt i allt, och där materia och medvetande hör ihop. Boken om det kom 1980.', s: [['Scientific American', 'https://www.scientificamerican.com/blog/cross-check/david-bohm-quantum-mechanics-and-enlightenment/']] },
    { k: 'upplevelse', h: 'Samtal med en andlig lärare', t: 'Bohm och den indiske läraren Jiddu Krishnamurti hade mer än trettio samtal. De talade om tid, om tanken, och om det går att se utan att det finns någon som ser.', s: [['Samtalen', 'https://bohmkrishnamurti.com']] }
  ],
  blackmore: [
    { k: 'tanke', t: 'Fråga dig: är jag medveten nu? Svaret är alltid ja. Men det säger bara hur det är när du frågar. Hur det var innan vet du inte, precis som med lampan i kylskåpet.', s: [['Susan Blackmore', 'https://www.susanblackmore.uk/chapters/turning-on-the-light-to-see-how-the-darkness-looks/']] },
    { k: 'rost', h: 'Ingen ström', t: 'Susan Blackmore tror inte att det flyter en ström av upplevelser i oss. Den sätts ihop i efterhand, när vi undrar. Hon har övat på frågan i många år, som på en gåta inom zen. Buddhist är hon inte.', s: [['The Dewdrop', 'https://thedewdrop.org/2020/01/06/am-i-conscious-now/']] },
    { k: 'upplevelse', h: 'Utanför kroppen', t: 'Som ung student i Oxford var hon med om att lämna kroppen, i flera timmar. Hon började forska för att visa att det var på riktigt. Med åren blev hon i stället en av de mest kända skeptikerna.', s: [['Psi Encyclopedia', 'https://psi-encyclopedia.spr.ac.uk/articles/susan-blackmore/']] }
  ],
  nagasena: [
    { k: 'tanke', t: 'Kung Milinda säger att han kom i en vagn. Är hjulen vagnen, frågar munken? Är axeln det, eller stången? Nej. Finns det något mer där, utöver delarna? Nej. Vagn är bara vad vi säger när de sitter ihop.', s: [['Liknelsen', 'https://encyclopediaofbuddhism.org/wiki/Simile_of_the_chariot']] },
    { k: 'rost', h: 'Och munken själv?', t: 'Så är det med mig också, säger Nagasena. Hår, hud, känslor och tankar finns. Men någon Nagasena utöver dem går inte att hitta. Namnet är till för att vi ska kunna tala med varandra.', s: [['Om vagnen', 'https://pressbooks.pub/sapientia/chapter/what-is-a-chariot']] },
    { k: 'rost', h: 'Kungen var grek', t: 'Milinda är det indiska namnet på Menandros, en grekisk kung i norra Indien på 100-talet före vår tideräkning. Om samtalet verkligen ägde rum vet ingen. Men någon skrev ner det, och det läses än.', s: [['Liknelsen', 'https://encyclopediaofbuddhism.org/wiki/Simile_of_the_chariot']] }
  ],
  fechner: [
    { k: 'tanke', t: 'Gustav Fechner förstörde sina ögon och levde i mörker i flera år. I oktober 1843 tog han av bindeln och gick ut i trädgården i Leipzig. Varje blomma lyste, som om ljuset kom inifrån den.', s: [['Harvard Divinity School', 'https://cswr.hds.harvard.edu/news/2025/12/16/gustav-fechner-and-vision-plant-soul']] },
    { k: 'rost', h: 'Växternas själ', t: 'Han tog det på allvar. År 1848 gav han ut boken Nanna, där han menar att även växter har ett inre liv. En människa har nerver, en blomma har något annat. Varför skulle bara det ena kunna känna?', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/entries/fechner/']] },
    { k: 'forskning', h: 'Han mätte sinnena', t: 'Samma person lade grunden till den moderna psykologin. Fechner mätte hur en känsla växer när till exempel ett ljus blir starkare. För honom var kropp och själ samma sak, sedd från två håll.', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/entries/fechner/']] }
  ],
  hildegard: [
    { k: 'tanke', t: 'Hildegard av Bingen såg världen som ett hjul. Ytterst brinner elden. Innanför finns stjärnor, vatten och luft, och mitt i står en människa. Samma liv går genom alltihop.', s: [['Christian History Institute', 'https://christianhistoryinstitute.org/magazine/article/all-life-has-its-roots-in-me']] },
    { k: 'rost', q: 'Jag, det eldiga livet, flammar över ängarnas skönhet, jag glänser i vattnet och brinner i solen, månen och stjärnorna.', by: 'Hildegard av Bingen, omkring 1170', s: [['Christian History Institute', 'https://christianhistoryinstitute.org/magazine/article/all-life-has-its-roots-in-me']] },
    { k: 'upplevelse', h: 'Ljuset hon såg', t: 'Hon berättar att hon såg ett stort ljus redan som liten. I vår tid har läkare gissat på migrän. Andra invänder att det är svårt att ställa en diagnos efter 850 år, och att det inte säger något om vad synerna betydde.', s: [['Artikel om migränen', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4103393']] }
  ],
  massimini: [
    { k: 'tanke', t: 'Marcello Massimini och hans kollegor knackar på hjärnan med en magnetisk puls genom skallen, och lyssnar med elektroder. Hos den som sover djupt dör ekot där det föddes. Hos den som är vaken går det från plats till plats.', s: [['MIT Technology Review', 'https://www.technologyreview.com/2021/08/25/1031776/the-hunt-for-hidden-signs-of-consciousness-in-unreachable-patients/']] },
    { k: 'forskning', h: 'Ett mått på ekot', t: 'Ekot går att packa ihop, som en fil i en dator. Ju svårare det är, desto rikare är ekot. Måttet skiljer vaken från sövd, och kan visa tecken på medvetande hos patienter som inte kan svara.', s: [['Måttet PCI', 'https://en.wikipedia.org/wiki/Perturbational_Complexity_Index'], ['Scientific American', 'https://www.scientificamerican.com/article/new-technique-seeks-to-me/']] },
    { k: 'forskning', h: 'Tanken bakom', t: 'Det första försöket gjordes 2005 tillsammans med Giulio Tononi, som står bakom idén om helheten. Om medvetande är att allt hänger ihop borde ekot visa det. Det gör det. Men andra teorier kan förklara samma eko.', s: [['Måttet PCI', 'https://en.wikipedia.org/wiki/Perturbational_Complexity_Index']] }
  ],
  fazang: [
    { k: 'tanke', t: 'Fazang ska ha ställt tio speglar runt en bild av Buddha: åtta runt om, en ovanför och en under. Sedan tände han en lampa. I varje spegel syntes alla de andra, med lampan i dem, utan slut.', s: [['Internet Encyclopedia of Philosophy', 'https://iep.utm.edu/fazang/']] },
    { k: 'rost', h: 'För en kejsarinna', t: 'Så ska han ha förklarat sin lära för kejsarinnan Wu. Varje sak i världen rymmer alla andra, och är ändå sig själv. Berättelsen kan vara en legend, men bilden är exakt.', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/archives/win2019/entries/buddhism-huayan/']] },
    { k: 'forskning', h: 'Ljuset här är uträknat', t: 'Bilden du ser är ingen målning. Ljuset följs från spegel till spegel, upp till sju gånger. Med riktiga speglar skulle det fortsätta tills ljuset tog slut.' }
  ],
  avicenna: [
    { k: 'tanke', t: 'Tänk dig att du skapas på en gång, svävande i tomma luften. Ögonen är täckta, och armar och ben rör inte vid varandra. Du vet inget om världen eller om din kropp. Vet du ändå att du finns? Ja, menar Avicenna.', s: [['Den svävande människan', 'https://en.wikipedia.org/wiki/Floating_man']] },
    { k: 'rost', h: 'Vad det visar', t: 'Då är det du kallar jag inte samma sak som din kropp, menade han. En vanlig invändning är att den som inte märker sin kropp ändå har en. Tankeförsöket diskuteras fortfarande, tusen år senare.', s: [['Den svävande människan', 'https://en.wikipedia.org/wiki/Floating_man']] },
    { k: 'forskning', h: 'Läkaren som reste västerut', t: 'Han hette Ibn Sina och levde i Persien. Hans böcker om medicin och filosofi översattes till latin och lästes i hela Europa. En av dem som använde dem var munken Eckhart, som du också kan möta här.', s: [['Eckhart och Avicenna', 'https://iris.unitn.it/handle/11572/78777']] }
  ],
  teresa: [
    { k: 'tanke', t: 'Teresa av Ávila skriver att själen är som ett slott av en enda diamant eller mycket klar kristall, med många rum. Det finns sju boningar, den ena innanför den andra. I den innersta finns ljuset.', s: [['Den inre borgen', 'https://www.ewtn.com/catholicism/library/interior-castle-12568']] },
    { k: 'upplevelse', h: 'Kvar på gården', t: 'Många själar stannar på den yttre gården hos vakterna, skriver hon. De undrar inte ens vad som finns längre in. Porten är bön och eftertanke. Vägen dit är alltså att vända sig inåt.', s: [['Den inre borgen', 'https://www.ewtn.com/catholicism/library/interior-castle-12568']] },
    { k: 'rost', h: 'En sommar och en höst', t: 'Hon började skriva den 2 juni 1577 och var klar i slutet av november. Då var hon 62 år. Boken läses än, också av människor som inte delar hennes tro.', s: [['Den inre borgen', 'https://ccel.org/ccel/teresa/castle2.all.html']] }
  ],
  james: [
    { k: 'tanke', t: 'Tänk om hjärnan inte gör ljuset utan släpper igenom det, som färgat glas. Då är det glaset som ger ljuset just din färg. Om glaset skadas ändras ljuset. Men det bevisar inte att ljuset kommer från glaset.', s: [['Human Immortality', 'https://en.wikisource.org/wiki/Human_Immortality:_Two_Supposed_Objections_to_the_Doctrine']] },
    { k: 'rost', q: 'Livet är som en kupol av mångfärgat glas som fläckar evighetens vita strålglans.', by: 'Percy Bysshe Shelley, 1821', t: 'William James lånade raderna från poeten Shelley till sin bok om odödlighet 1898.', s: [['Human Immortality', 'https://en.wikisource.org/wiki/Human_Immortality:_Two_Supposed_Objections_to_the_Doctrine']] },
    { k: 'forskning', h: 'Han som gillade Fechner', t: 'James var en av psykologins grundare. År 1904 skrev han förordet till en av Fechners böcker, och senare ägnade han honom en hel föreläsning. Fem år senare fick han träffa en ung läkare som hette Jung.', s: [['Fechner', 'https://plato.stanford.edu/entries/fechner/'], ['James och Jung', 'https://www.scielo.br/j/pe/a/vb79VCznzrdWN4pvTSmshrr/?lang=en']] }
  ],
  blake: [
    { k: 'tanke', t: 'Vi ser inte allt som finns, menade William Blake. Vi ser det som kommer in genom sinnena, och de är smala springor. Han trodde att de går att vidga.', s: [['Om grottan', 'https://viscomi.sites.oasis.unc.edu/viscomi/caves.htm']] },
    { k: 'rost', q: 'Om sinnenas dörrar blev rena skulle allt visa sig för människan som det är: oändligt.', by: 'William Blake, omkring 1790', s: [['Om grottan', 'https://viscomi.sites.oasis.unc.edu/viscomi/caves.htm']] },
    { k: 'upplevelse', h: 'Orden som blev ett band', t: 'År 1954 lånade författaren Aldous Huxley orden till en bok om vad han såg efter att ha tagit meskalin. Tio år senare tog en rockgrupp sitt namn från boken. De kallade sig The Doors.', s: [['Quote Investigator', 'https://quoteinvestigator.com/2010/11/17/rock-doors-between/']] }
  ],
  jung: [
    { k: 'tanke', t: 'Det du minns och tänker är blomman. Under marken finns något som är större än du, och som människor delar. Carl Jung kallade det det kollektiva omedvetna.', s: [['Ur hans minnen', 'https://carljungdepthpsychologysite.blog/2020/03/23/eflections-prologue-2/']] },
    { k: 'rost', q: 'Livet har alltid för mig liknat en växt som lever på sin rotstock. Det vi ser är blomman, som försvinner. Rotstocken finns kvar.', by: 'Carl Jung, i sina minnen', s: [['Citatet', 'https://libquotes.com/carl-jung/quote/lbz8h0s']] },
    { k: 'upplevelse', h: 'Ljuset som återkom', t: 'I en text om en gammal kinesisk bok tar Jung upp Hildegards ljus. Han menade att människor i skilda tider och länder möter liknande bilder inom sig, eftersom roten är densamma.', s: [['Jungs samlade verk, band 13', 'https://iaap.org/resources/academic-resources/collected-works-abstracts/volume-13-alchemical-studies/']] }
  ],
  tagore: [
    { k: 'tanke', t: 'För Rabindranath Tagore slutar du inte vid huden. Det som slår i ditt hjärta slår också i gräset, i trädet och i havet. Pulsen du ser börjar i kroppen och går hela vägen ut.', s: [['Dikten', 'https://poets.org/poem/gitanjali-69']] },
    { k: 'rost', q: 'Samma livets ström som går genom mina ådror natt och dag går genom världen och dansar i takt.', by: 'Rabindranath Tagore, Gitanjali', s: [['Dikten', 'https://poets.org/poem/gitanjali-69']] },
    { k: 'upplevelse', h: 'Verser i barndomen', t: 'Som barn läste han högt ur Upanishaderna, de gamla indiska skrifter som Shankara hade förklarat tusen år tidigare. År 1913 fick han Nobelpriset i litteratur.', s: [['Mina minnen', 'https://standardebooks.org/ebooks/rabindranath-tagore/my-reminiscences/the-macmillan-company/text/chapter-13']] }
  ],
  schopenhauer: [
    { k: 'tanke', t: 'Enskilda saker är som dropparna i ett vattenfall, skrev Arthur Schopenhauer. De byts ut hela tiden. Men när vi bara betraktar, utan att vilja något, ser vi det som består. Det är som regnbågen som står stilla över forsen.', s: [['Victorian Web', 'https://victorianweb.org/philosophy/schopenhauer2.html']] },
    { k: 'rost', h: 'En enda vilja', t: 'Under allt vi ser finns en enda kraft, menade han. Han kallade den viljan. I dig känns den inifrån, som hunger och längtan. I stenen och i vågen är det samma sak, sedd utifrån.', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/entries/schopenhauer/']] },
    { k: 'upplevelse', h: 'Livets tröst', t: 'Han läste Upanishaderna, de gamla indiska skrifterna, i en översättning till latin. De har varit mitt livs tröst, skrev han. Långt senare fick fysikern Schrödinger upp ögonen för dem genom honom.', s: [['Om hans läsning', 'https://download.uni-mainz.de/fb05-philosophie-schopenhauer/files/2020/03/2012_App.pdf'], ['Schrödingers källor', 'https://onlinelibrary.wiley.com/doi/full/10.1002/bewi.202400027']] }
  ],
  shankara: [
    { k: 'tanke', t: 'Rymden i en kruka ser ut att vara krukans egen. Så ser medvetandet ut att vara ditt eget. När krukan går sönder händer ingenting med rymden. Den var hel hela tiden.', s: [['Verserna och förklaringen', 'https://www.wisdomlib.org/hinduism/book/mandukya-upanishad-karika-bhashya/d/doc143674.html']] },
    { k: 'rost', h: 'Äldre än Shankara', t: 'Bilden finns i verser av Gaudapada, som Shankara förklarade. Där står att när krukan går sönder blir rymden i den ett med rymden utanför. Så är det med själarna också, säger texten.', s: [['Verserna och förklaringen', 'https://www.wisdomlib.org/hinduism/book/mandukya-upanishad-karika-bhashya/d/doc143674.html']] },
    { k: 'rost', h: 'Inte två', t: 'Läran heter advaita, som betyder inte två. Du är inte en liten del av medvetandet, säger den. Du är det. Du har bara trott att du var krukan.', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/entries/shankara/']] }
  ],
  schrodinger: [
    { k: 'tanke', t: 'Från två dalar i Himalaya såg man två toppar, och gav dem olika namn. Sedan visade det sig att det var samma berg. Så är det med alla som säger jag, menade Erwin Schrödinger.', s: [['Wikiquote', 'https://en.wikiquote.org/wiki/Erwin_Schr%C3%B6dinger']] },
    { k: 'rost', q: 'Medvetandet är ett ental, vars flertal är okänt.', by: 'Erwin Schrödinger', t: 'Ingen har någonsin upplevt mer än ett medvetande, menade han. Att det verkar finnas många är som bilder i en sal med speglar.', s: [['Wikiquote', 'https://en.wikiquote.org/wiki/Erwin_Schr%C3%B6dinger']] },
    { k: 'forskning', h: 'Fysikern som läste Indien', t: 'Schrödinger fann en av kvantfysikens viktigaste ekvationer. Genom Schopenhauer kom han till de indiska skrifterna. Hans anteckningar visar att det mest var Shankaras tolkning han följde.', s: [['Artikeln', 'https://onlinelibrary.wiley.com/doi/full/10.1002/bewi.202400027']] }
  ],
  eckhart: [
    { k: 'tanke', t: 'För Mäster Eckhart finns det inte först en människa och sedan en Gud, som tittar på varandra. I själva seendet är de ett. Den som ser och den som blir sedd är samma.', s: [['Predikan', 'https://en.wikisource.org/wiki/Sermons_(Meister_Eckhart)/True_Hearing']] },
    { k: 'rost', q: 'Ögat som jag ser Gud med är samma öga som Gud ser mig med: ett öga, ett vetande, en kärlek.', by: 'Mäster Eckhart, omkring 1300', s: [['Predikan', 'https://en.wikisource.org/wiki/Sermons_(Meister_Eckhart)/True_Hearing']] },
    { k: 'rost', h: 'Farliga ord', t: 'Tankarna ledde till att han anklagades för att lära fel. År 1329, när han redan var död, fördömde påven 28 av hans satser. Predikningarna fortsatte ändå att läsas.', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/entries/meister-eckhart/']] }
  ],
  uexkull: [
    { k: 'tanke', t: 'Blås i tanken en såpbubbla runt varje djur på ängen, skrev Jakob von Uexküll. Stig sedan in i en av dem. Genast är ängen en annan. Mycket försvinner, och annat börjar lysa. Han kallade det djurets omvärld.', s: [['Ur hans text', 'https://www.faculty.umb.edu/gary_zabel/Courses/Bodies,%20Souls,%20and%20Robots/Texts/05_umwelt.html']] },
    { k: 'forskning', h: 'Fästingens tre tecken', t: 'Fästingen bryr sig inte om ängens färger eller ljud. Den väntar på tre tecken: lukten av ett däggdjur, värmen från det och känslan av hår och hud. Mer finns inte i dess värld.', s: [['Ur hans text', 'https://www.faculty.umb.edu/gary_zabel/Courses/Bodies,%20Souls,%20and%20Robots/Texts/05_umwelt.html']] },
    { k: 'forskning', h: 'En mörk sida', t: 'Uexküll var inblandad i nazismen på 1930-talet. Forskning från 2021 visar att det var mer än man länge trodde. Tanken om djurens världar används fortfarande, och det här hör till historien om den.', s: [['Wikipedia', 'https://en.wikipedia.org/wiki/Jakob_von_Uexk%C3%BCll']] }
  ],
  zhuangzi: [
    { k: 'tanke', t: 'I drömmen var han en fjäril som flög omkring och var nöjd. Han visste inget om någon Zhuangzi. Sedan vaknade han, och där låg han. Vilken av dem var det som drömde?', s: [['Berättelsen', 'https://pages.ucsd.edu/~dkjordan/chin/LaoJuang/ButterflyDream-e.html']] },
    { k: 'rost', h: 'Hans egen fråga', t: 'Nu visste han inte om han var Zhuangzi, som hade drömt att han var en fjäril, eller en fjäril, som drömde att den var Zhuangzi. Mer än så säger han inte. Frågan får stå öppen.', s: [['Zhuangzi', 'https://www2.hawaii.edu/~freeman/courses/phil394/Zhuangzi.pdf']] },
    { k: 'rost', h: 'Tingens förvandling', t: 'Mellan Zhuangzi och fjärilen måste det ändå finnas någon skillnad, slutar berättelsen. Det är det som kallas tingens förvandling. Kanske är allt på väg att bli något annat.', s: [['Berättelsen', 'https://pages.ucsd.edu/~dkjordan/chin/LaoJuang/ButterflyDream-e.html']] }
  ],
  sagan: [
    { k: 'tanke', t: 'Kolet i din kropp och järnet i ditt blod bildades inne i stjärnor, långt innan jorden fanns. Nu sitter stoffet här och undrar var det kommer ifrån. Då är det universum som undrar, menade Carl Sagan.', s: [['The Planetary Society', 'https://www.planetary.org/articles/20131014-cosmos-with-comos-the-shores-of-the-cosmic-ocean']] },
    { k: 'rost', q: 'Vi är gjorda av stjärnstoff. Vi är ett sätt för kosmos att känna sig självt.', by: 'Carl Sagan, tv-serien Cosmos, 1980', s: [['The Planetary Society', 'https://www.planetary.org/articles/20131014-cosmos-with-comos-the-shores-of-the-cosmic-ocean']] },
    { k: 'upplevelse', h: 'En källa till andlighet', t: 'Sagan var känd för att kräva bevis. Ändå skrev han att vetenskap och andlighet går ihop, och att vetenskapen till och med är en djup källa till det andliga. Han menade förundran, inte något övernaturligt.', s: [['The Marginalian', 'https://www.themarginalian.org/2013/06/12/carl-sagan-on-science-and-spirituality/']] }
  ],
  ibnarabi: [
    { k: 'tanke', t: 'Världen fanns, skriver Ibn Arabi, men som en spegel som ingen hade putsat. Människan är det som gör den blank. I oss kan allt som finns få syn på sig självt.', s: [['Kapitlet om Adam', 'https://besharapublications.org.uk/adam/']] },
    { k: 'rost', h: 'Den dolda skatten', t: 'Han kom ofta tillbaka till ett gammalt ord, där Gud säger: jag var en dold skatt och ville bli känd, och därför skapade jag världen. Kanske finns vi för att något vill bli sett.', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/entries/ibn-arabi/']] },
    { k: 'rost', h: 'Nästan samma ord', t: 'Omkring 750 år senare säger astronomen Carl Sagan att vi är ett sätt för kosmos att känna sig självt. Den ene talar om Gud och den andre om stjärnor. Meningen är nästan densamma.', s: [['Kapitlet om Adam', 'https://besharapublications.org.uk/adam/']] }
  ],
  samtalet: [
    { k: 'tanke', t: 'Här sitter alla tjugofyra i den ordning de levde, den äldsta bredvid den yngsta. En hel tråd går mellan dem som läste eller träffade varandra, eller som läste samma skrifter. En prickad tråd betyder att tankarna liknar varandra, och inte mer än så.' },
    { k: 'rost', h: 'Den längsta tråden', t: 'Mer än 2 100 år skiljer Zhuangzi från Cajal. Den ene tänkte på drömmar och den andre på celler. När de skulle säga vad själen är såg båda en fjäril.' },
    { k: 'forskning', h: 'Från Indien till fysiken', t: 'Följ de hela trådarna. Shankara förklarar gamla skrifter. Schopenhauer läser samma skrifter på latin. Schrödinger läser Schopenhauer. Penrose skriver förord till Schrödinger. Från en vis i Indien till en fysiker i Oxford är det bara tre steg.', s: [['Schrödingers källor', 'https://onlinelibrary.wiley.com/doi/full/10.1002/bewi.202400027'], ['Penroses förord', 'https://resolve.cambridge.org/core/books/abs/what-is-life/foreword/86B60313A9F97D46E711ED35CDFE57E4']] },
    { k: 'forskning', h: 'Varför är de så lika?', t: 'Somliga tror att alla har skymtat samma sanning, från olika håll. Andra tror att varje tid och tro formar det den ser, och att vi hittar likheter för att vi letar efter dem. Forskarna är inte överens.', s: [['Stanford Encyclopedia', 'https://plato.stanford.edu/entries/mysticism/']] }
  ]
}
