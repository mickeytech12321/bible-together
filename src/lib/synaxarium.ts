/* Curated major Synaxarium commemorations, keyed by Coptic month/day.
   This is NOT the full Synaxarium text: no openly-licensed full EN/AR dataset
   was found (see docs/synaxarium-sources.md). Dates/titles of the entries
   added in this expansion were checked against the published Synaxarium
   day-index cited there; every summary below is short and original to this
   app, in English and Arabic. The calendar page links out to St-Takla for
   the full daily text. */
export type SynaxariumEntry={month:number;day:number;en:string;ar:string;summaryEn:string;summaryAr:string;chapterId?:string;source?:string};
const E=(month:number,day:number,en:string,ar:string,summaryEn:string,summaryAr:string,chapterId?:string,source='synaxarium-index'):SynaxariumEntry=>({month,day,en,ar,summaryEn,summaryAr,chapterId,source});
export const SYNAXARIUM:SynaxariumEntry[]=[
 /* 1 Tout */
 E(1,1,'Nayrouz — Feast of the Martyrs','عيد النيروز — عيد الشهداء','The Coptic New Year, commemorating the martyrs who shed their blood for the faith under Diocletian and in every age.','رأس السنة القبطية، تذكار الشهداء الذين سفكوا دماءهم من أجل الإيمان في عصر دقلديانوس وكل العصور.'),
 E(1,1,'Martyrdom of St Bartholomew the Apostle','استشهاد القديس برثلماوس الرسول','One of the Twelve, martyred after preaching the Gospel in distant lands.','أحد الاثني عشر رسولًا، استشهد بعد أن بشّر بالإنجيل في بلاد بعيدة.','MAT-10'),
 E(1,2,'Martyrdom of St John the Baptist','استشهاد القديس يوحنا المعمدان','St John the Baptist was beheaded by Herod Antipas for rebuking his unlawful marriage.','استشهد القديس يوحنا المعمدان بقطع رأسه على يد هيرودس أنتيباس لتوبيخه إياه على زواجه غير الشرعي.','MRK-6'),
 E(1,7,'Departure of St Dioscorus, Pope of Alexandria','نياحة القديس ديسقوروس بابا الإسكندرية','The 25th Pope of Alexandria, exiled after the Council of Chalcedon for defending the faith of St Cyril.','البابا الخامس والعشرون للإسكندرية، نُفي بعد مجمع خلقدونية دفاعًا عن إيمان القديس كيرلس.'),
 E(1,8,'Departure of Moses the Prophet','نياحة موسى النبي','The lawgiver who led Israel out of Egypt and received the Ten Commandments on Mount Sinai.','كليم الله الذي أخرج إسرائيل من مصر وتسلّم الوصايا العشر على جبل سيناء.','DEU-34'),
 E(1,8,'Martyrdom of Zechariah the Priest','استشهاد زكريا الكاهن','Father of St John the Baptist, martyred in the Temple according to tradition.','والد القديس يوحنا المعمدان، استشهد في الهيكل بحسب التقليد.','LUK-1'),
 E(1,12,'Third Ecumenical Council at Ephesus','المجمع المسكوني الثالث في أفسس','The council of 431 AD that affirmed the Virgin Mary as Theotokos, Mother of God, against Nestorius.','مجمع سنة 431م الذي أكّد أن السيدة العذراء هي والدة الإله ضد نسطور.'),
 E(1,17,'Feast of the Cross — Discovery of the Holy Cross','عيد الصليب — ظهور الصليب المقدس','St Helena found the wood of the Holy Cross in Jerusalem in 326 AD, and the true Cross was revealed by a miracle of healing.','وجدت الملكة هيلانة خشبة الصليب المقدس في أورشليم سنة 326م، وظهر الصليب الحقيقي بمعجزة شفاء.'),
 E(1,22,'Martyrdom of St Julius of Aqfahs','استشهاد القديس يوليوس الأقفهصي','The writer of the martyrs\u2019 biographies, who cared for their bodies and was himself martyred.','كاتب سير الشهداء، الذي اهتم بأجسادهم واستشهد هو أيضًا.'),
 E(1,26,'Annunciation of the Archangel Gabriel to Zacharias','بشارة رئيس الملائكة غبريال لزكريا الكاهن','Gabriel announces the birth of John the Baptist to the priest Zacharias in the Temple.','أعلن غبريال لزكريا الكاهن في الهيكل عن ميلاد يوحنا المعمدان.','LUK-1'),
 /* 2 Baba */
 E(2,4,'Martyrdom of St Bacchus','استشهاد القديس باخوس','Companion of St Sergius; the two soldier-martyrs confessed Christ together under Maximian.','رفيق القديس سرجيوس، اعترف الجنديان الشهيدان بالمسيح معًا في عهد مكسيميانوس.'),
 E(2,10,'Martyrdom of St Sergius','استشهاد القديس سرجيوس','The soldier-martyr, companion of St Bacchus, martyred a few days after him.','الجندي الشهيد رفيق القديس باخوس، استشهد بعده بأيام.'),
 E(2,12,'Martyrdom of St Matthew the Evangelist','استشهاد القديس متى الإنجيلي','The tax collector called by Christ, author of the first Gospel.','العشّار الذي دعاه المسيح، وكاتب الإنجيل الأول.','MAT-9'),
 E(2,20,'Departure of St John the Short','نياحة القديس يوحنا القصير','The humble monk of Scetis famed for obedience, who watered a dry stick until it blossomed.','راهب شيهيت المتواضع المشهور بالطاعة، سقى عصا يابسة حتى أزهرت.'),
 E(2,22,'Martyrdom of St Luke the Evangelist','استشهاد القديس لوقا الإنجيلي','The physician and evangelist, companion of St Paul and author of the Gospel and Acts.','الطبيب والإنجيلي، رفيق القديس بولس وكاتب الإنجيل وسفر الأعمال.','LUK-1'),
 E(2,24,'Departure of St Hilarion the Anchorite','نياحة القديس هيلاريون المتوحد','A founder of monastic life in Palestine, disciple of St Anthony the Great.','من مؤسسي الرهبنة في فلسطين، وتلميذ القديس أنطونيوس الكبير.'),
 E(2,29,'Martyrdom of St Demetrius of Thessalonica','استشهاد القديس ديمتريوس التسالونيكي','The soldier-martyr of Thessalonica, martyred under Diocletian.','الجندي الشهيد من تسالونيكي، استشهد في عهد دقلديانوس.'),
 /* 3 Hator */
 E(3,8,'Commemoration of the Four Incorporeal Creatures','تذكار الأربعة حيوانات غير المتجسدين','The four living creatures around the throne of God, seen by Ezekiel and St John.','الأربعة الكائنات الحية حول عرش الله، الذين رآهم حزقيال والقديس يوحنا.','REV-4'),
 E(3,11,'Departure of St Anna, Mother of the Virgin','نياحة القديسة حنة أم السيدة العذراء','Mother of the Theotokos, who with St Joachim prayed for a child in old age.','أم والدة الإله، التي صلّت مع القديس يواقيم من أجل طفل في شيخوختهما.'),
 E(3,12,'Feast of St Michael the Archangel','عيد رئيس الملائكة ميخائيل','The monthly commemoration of the Archangel Michael, captain of the heavenly hosts.','التذكار الشهري لرئيس الملائكة ميخائيل، رئيس جند السماء.','DAN-10'),
 E(3,15,'Martyrdom of St Mina the Wonderworker','استشهاد القديس مينا العجائبي','St Mina, a Roman soldier from Egypt, confessed Christ before Diocletian and was martyred in 309 AD; his shrine at Mariout is famed for miracles.','القديس مينا، جندي روماني من مصر، اعترف بالمسيح أمام دقلديانوس واستشهد سنة 309م، ومزاره بمريوط مشهور بالمعجزات.'),
 E(3,17,'Departure of St John Chrysostom','نياحة القديس يوحنا ذهبي الفم','Patriarch of Constantinople and great preacher, exiled for rebuking the imperial court.','بطريرك القسطنطينية والواعظ العظيم، نُفي لتوبيخه البلاط الإمبراطوري.'),
 E(3,22,'Martyrdom of Sts Cosmas and Damian','استشهاد القديسين قزمان ودميان','The physician brothers who healed without payment and were martyred with their brothers and mother.','الأخوان الطبيبان اللذان شفيا المرضى بلا أجر واستشهدا مع إخوتهما وأمهما.'),
 E(3,24,'Commemoration of the Twenty-Four Priests','تذكار الأربعة والعشرين قسيسًا','The twenty-four elders who worship before the throne of God in the Revelation.','الأربعة والعشرون شيخًا الذين يسجدون أمام عرش الله في سفر الرؤيا.','REV-4'),
 E(3,25,'Martyrdom of St Mercurius (Abu Sefein)','استشهاد القديس مرقوريوس أبي سيفين','The soldier-martyr of the two swords, martyred under Decius.','الجندي الشهيد صاحب السيفين، استشهد في عهد ديسيوس.'),
 E(3,29,'Martyrdom of St Peter, Seal of the Martyrs','استشهاد القديس بطرس خاتم الشهداء','The 17th Pope of Alexandria, martyred under Diocletian; with him the era of persecution is sealed.','البابا السابع عشر للإسكندرية، استشهد في عهد دقلديانوس، وبه خُتم عصر الاضطهاد.'),
 /* 4 Koiak */
 E(4,3,'Entry of the Virgin Mary into the Temple','دخول السيدة العذراء إلى الهيكل','The presentation of the child Mary in the Temple at three years old.','تقديم الطفلة مريم إلى الهيكل وهي في الثالثة من عمرها.','LUK-1'),
 E(4,4,'Martyrdom of St Andrew the Apostle','استشهاد القديس أندراوس الرسول','The first-called apostle, brother of St Peter, martyred on an X-shaped cross.','أول المدعوين، أخو القديس بطرس، استشهد على صليب على شكل حرف X.','JHN-1'),
 E(4,7,'Departure of St Matthew the Poor','نياحة القديس متى المسكين','The modern monastic father of St Macarius Monastery in Wadi El Natrun, departed in 2006.','أب الرهبنة المعاصر في دير القديس مكاريوس بوادي النطرون، تنيّح سنة 2006م.'),
 E(4,8,'Martyrdom of St Barbara','استشهاد القديسة بربارة','St Barbara, a young virgin of Nicomedia, was martyred by her own father for her faith in Christ.','القديسة بربارة، عذراء من نيقوميدية، استشهدت على يد والدها بسبب إيمانها بالمسيح.'),
 E(4,8,'Departure of St Samuel the Confessor','نياحة القديس صموئيل المعترف','Founder of the Qalamun Monastery, who lost an eye confessing the faith against the Chalcedonian decree.','مؤسس دير القلمون، فقد عينه وهو يعترف بالإيمان ضد قرار خلقدونية.'),
 E(4,10,'Departure of St Nicholas of Myra','نياحة القديس نيقولاوس أسقف ميرا','The bishop famed for secret charity to the poor and for defending the faith at Nicaea.','الأسقف المشهور بعطائه السري للفقراء ودفاعه عن الإيمان في مجمع نيقية.'),
 E(4,22,'Feast of the Archangel Gabriel','عيد رئيس الملائكة غبريال','Commemoration of Gabriel, the archangel of the annunciations to Zacharias and to the Virgin Mary.','تذكار غبريال، رئيس الملائكة المبشّر لزكريا وللسيدة العذراء مريم.','LUK-1'),
 E(4,23,'Departure of David the Prophet and King','نياحة داود النبي والملك','The psalmist king of Israel, from whose line Christ was born according to the flesh.','ملك إسرائيل صاحب المزامير، الذي من نسله وُلد المسيح بالجسد.','PSA-23'),
 E(4,24,'Martyrdom of St Ignatius of Antioch','استشهاد القديس إغناطيوس الأنطاكي','Bishop of Antioch, thrown to the beasts in Rome after writing letters to the churches on the way.','أسقف أنطاكية، أُلقي للوحوش في روما بعد أن كتب رسائل إلى الكنائس في الطريق.'),
 E(4,25,'Departure of St John Kame','نياحة القديس يوحنا كاما','The priest-monk of Scetis remembered for humility and love of the poor.','الكاهن الراهب من شيهيت، المشهور بالتواضع ومحبة الفقراء.'),
 E(4,29,'Feast of the Nativity','عيد الميلاد المجيد','The birth of our Lord Jesus Christ in Bethlehem, announced by angels to the shepherds. In years when 29 Koiak falls on 8 January the Church keeps the feast on 7 January (28 Koiak).','ميلاد ربنا يسوع المسيح في بيت لحم، الذي بشر به الملائكة الرعاة. وفي السنوات التي يقع فيها 29 كيهك في 8 يناير تحتفل الكنيسة بالعيد في 7 يناير (28 كيهك).','LUK-2'),
 /* 5 Toba */
 E(5,1,'Martyrdom of St Stephen the Archdeacon','استشهاد القديس إسطفانوس رئيس الشمامسة','St Stephen, the first martyr, was stoned outside Jerusalem while praying for his persecutors.','القديس إسطفانوس، أول الشهداء، رُجم خارج أورشليم وهو يصلي من أجل مضطهديه.','ACT-7'),
 E(5,3,'Martyrdom of the Children of Bethlehem','استشهاد أطفال بيت لحم','The infants killed by Herod in his attempt to destroy the newborn King.','الأطفال الذين قتلهم هيرودس في محاولته قتل الملك المولود.','MAT-2'),
 E(5,4,'Departure of St John the Evangelist','نياحة القديس يوحنا الإنجيلي','The beloved disciple, apostle of love, who departed in Ephesus at an old age.','التلميذ الحبيب ورسول المحبة، تنيّح في أفسس شيخًا.','JHN-21'),
 E(5,6,'Feast of the Circumcision','عيد الختان','On the eighth day, the child Jesus was circumcised according to the Law and given the name Jesus.','في اليوم الثامن خُتن الطفل يسوع حسب الناموس ودُعي اسمه يسوع.','LUK-2'),
 E(5,6,'Departure of St Basil the Great','نياحة القديس باسيليوس الكبير','Archbishop of Caesarea, father of communal monasticism and author of a divine liturgy.','رئيس أساقفة قيصرية، وأبو الرهبنة الجماعية، وواضع قداس إلهي.'),
 E(5,11,'Feast of the Theophany','عيد الغطاس المجيد','The baptism of the Lord Jesus in the Jordan by St John the Baptist, when the heavens opened and the Spirit descended as a dove.','معمودية الرب يسوع في نهر الأردن على يد القديس يوحنا المعمدان، حيث انفتحت السماوات ونزل الروح القدس مثل حمامة.','MAT-3'),
 E(5,13,'Feast of the Wedding at Cana','عيد عرس قانا الجليل','At the wedding in Cana of Galilee, the Lord turned water into wine — the first of His signs.','في عرس قانا الجليل حوّل الرب الماء إلى خمر، وكانت هذه أولى آياته.','JHN-2'),
 E(5,13,'Martyrdom of St Demiana','استشهاد القديسة دميانة','St Demiana and the forty virgins were martyred under Diocletian after refusing to worship idols.','استشهدت القديسة دميانة والأربعون عذراء في عصر دقلديانوس لرفضهن عبادة الأوثان.'),
 E(5,21,'Departure of the Virgin Mary','نياحة السيدة العذراء مريم','The repose of the Theotokos, whose body was later taken up to heaven (16 Mesra).','نياحة والدة الإله، التي صُعد بجسدها لاحقًا إلى السماء (16 مسرى).'),
 E(5,22,'Departure of St Anthony the Great','نياحة القديس أنطونيوس الكبير','St Anthony, father of monasticism, departed in 356 AD at the age of 105 after a life of prayer in the Eastern Desert.','تنيّح القديس أنطونيوس أبو الرهبان سنة 356م عن عمر 105 سنوات بعد حياة صلاة في البرية الشرقية.'),
 E(5,23,'Martyrdom of St Timothy the Apostle','استشهاد القديس تيموثاوس الرسول','Disciple of St Paul and first bishop of Ephesus, martyred for rebuking idolatry.','تلميذ القديس بولس وأول أسقف على أفسس، استشهد لتوبيخه عبادة الأوثان.','1TI-1'),
 E(5,26,'Martyrdom of the Forty-Nine Elders of Scetis','استشهاد التسعة والأربعين شهيدًا شيوخ شيهيت','The elders of Scetis martyred by raiders while refusing to flee their monastery.','شيوخ شيهيت الذين استشهدوا على يد الغزاة رافضين ترك ديرهم.'),
 /* 6 Amshir */
 E(6,2,'Departure of St Paul the First Hermit','نياحة القديس بولا أول السوّاح','The first hermit, who lived some ninety years in the Eastern Desert and was buried by St Anthony.','أول السوّاح، عاش نحو تسعين سنة في البرية الشرقية ودفنه القديس أنطونيوس.'),
 E(6,8,'Feast of the Presentation','عيد دخول السيد المسيح الهيكل','The child Jesus was presented in the Temple, where Simeon the elder and Anna the prophetess received Him.','قُدّم الطفل يسوع إلى الهيكل حيث قبله سمعان الشيخ وحنة النبية.','LUK-2'),
 E(6,8,'Martyrdom of the Twenty-One Martyrs of Libya','استشهاد الواحد والعشرين شهيدًا في ليبيا','The twenty Coptic workers and their Ghanaian companion martyred in Libya in 2015, canonised by the Holy Synod.','العمال الأقباط العشرون ورفيقهم الغاني الذين استشهدوا في ليبيا سنة 2015م واعترف بهم المجمع المقدس شهداء.'),
 E(6,14,'Departure of St Severus of Antioch','نياحة القديس ساويرس الأنطاكي','Patriarch of Antioch and defender of the faith, who lived in Egypt in exile.','بطريرك أنطاكية والمدافع عن الإيمان، عاش في مصر منفيًا.'),
 E(6,16,'Departure of St Elizabeth, Mother of John the Baptist','نياحة القديسة أليصابات أم يوحنا المعمدان','The righteous wife of Zacharias, who bore the Forerunner in her old age.','زوجة زكريا البارة، التي ولدت السابق في شيخوختها.','LUK-1'),
 E(6,21,'Martyrdom of St Onesimus','استشهاد القديس أنسيموس','The runaway slave converted by St Paul, later a bishop and martyr.','العبد الهارب الذي آمن على يد القديس بولس، وصار أسقفًا وشهيدًا.','PHM-1'),
 E(6,29,'Martyrdom of St Polycarp of Smyrna','استشهاد القديس بوليكاربوس أسقف سميرنا','Disciple of St John the Evangelist, burned alive at eighty-six years old.','تلميذ القديس يوحنا الإنجيلي، أُحرق حيًا وهو في السادسة والثمانين.'),
 E(6,30,'Finding of the Head of St John the Baptist','ظهور رأس القديس يوحنا المعمدان','Commemoration of the finding of the head of the Forerunner.','تذكار ظهور رأس السابق يوحنا المعمدان.','MRK-6'),
 /* 7 Baramhat */
 E(7,8,'Martyrdom of St Matthias the Apostle','استشهاد القديس متياس الرسول','Chosen by lot to replace Judas among the Twelve.','اختير بالقرعة ليحل محل يهوذا بين الاثني عشر.','ACT-1'),
 E(7,10,'Feast of the Cross — Appearance of the Cross','عيد الصليب — تذكار ظهور الصليب','Commemorates the appearance of the Cross in the sky over Jerusalem in the days of St Cyril of Jerusalem.','تذكار ظهور الصليب في سماء أورشليم في أيام القديس كيرلس الأورشليمي.'),
 E(7,13,'Martyrdom of the Forty Martyrs of Sebaste','استشهاد الأربعين شهيدًا بسبسطية','The forty soldiers who froze in a lake for refusing to sacrifice to idols.','الجنود الأربعون الذين تجمّدوا في بحيرة لرفضهم الذبح للأوثان.'),
 E(7,20,'Raising of Lazarus','إقامة لعازر من الموت','The Lord raised His friend Lazarus of Bethany after four days in the tomb.','أقام الرب صديقه لعازر من بيت عنيا بعد أربعة أيام في القبر.','JHN-11'),
 E(7,22,'Departure of St Cyril of Jerusalem','نياحة القديس كيرلس الأورشليمي','Bishop of Jerusalem, famed for his catechetical lectures to those preparing for baptism.','أسقف أورشليم، المشهور بعظاته التعليمية للمقبلين على المعمودية.'),
 E(7,23,'Departure of Daniel the Prophet','نياحة دانيال النبي','The prophet who interpreted dreams in Babylon and was delivered from the lions\u2019 den.','النبي الذي فسّر الأحلام في بابل ونجا من جب الأسود.','DAN-6'),
 E(7,24,'Apparition of the Virgin Mary at Zeitoun','ظهور السيدة العذراء بالزيتون','The apparitions of the Theotokos over her church in Zeitoun, Cairo, beginning in 1968.','ظهورات والدة الإله فوق كنيستها بالزيتون في القاهرة بدءًا من سنة 1968م.'),
 E(7,27,'Departure of St Macarius the Great','نياحة القديس مكاريوس الكبير','Father of the monks of Scetis, famed for humility and for receiving all with love.','أب رهبان شيهيت، المشهور بالاتضاع واستقبال الجميع بمحبة.'),
 E(7,29,'Feast of the Annunciation','عيد البشارة','The Archangel Gabriel announced to the Virgin Mary that she would bear the Son of God.','بشّر الملاك جبرائيل السيدة العذراء مريم بأنها ستلد ابن الله.','LUK-1'),
 /* 8 Baramouda */
 E(8,1,'Departure of Aaron the Priest','نياحة هارون الكاهن','Brother of Moses and first high priest of Israel.','أخو موسى وأول رئيس كهنة لإسرائيل.','NUM-20'),
 E(8,5,'Commemoration of Ezekiel the Prophet','تذكار حزقيال النبي','The prophet of the exile who saw the glory of God and the valley of dry bones.','نبي السبي الذي رأى مجد الله ووادي العظام اليابسة.','EZK-37'),
 E(8,6,'Departure of St Mary of Egypt','نياحة القديسة مريم المصرية','From a life of sin in Alexandria to decades of repentance in the desert across the Jordan.','من حياة الخطية في الإسكندرية إلى عقود من التوبة في برية الأردن.'),
 E(8,7,'Departure of St Joachim, Grandfather of Christ','نياحة القديس يواقيم جد المسيح','Father of the Virgin Mary, who with St Anna prayed for a child.','والد السيدة العذراء مريم، الذي صلّى مع القديسة حنة من أجل طفل.'),
 E(8,17,'Martyrdom of St James, Brother of John','استشهاد القديس يعقوب أخي يوحنا','The first apostle martyred, killed by Herod Agrippa.','أول رسول استشهد، قتله هيرودس أغريباس.','ACT-12'),
 E(8,23,'Martyrdom of St George','استشهاد القديس مارجرجس','St George, the prince of martyrs, endured seven years of torture under Diocletian and was martyred in 303 AD.','القديس مارجرجس أمير الشهداء احتمل سبع سنوات من العذاب في عصر دقلديانوس واستشهد سنة 303م.'),
 E(8,30,'Martyrdom of St Mark the Evangelist','استشهاد القديس مارمرقس الرسول','St Mark, evangelist and founder of the Church of Alexandria, was martyred in 68 AD.','القديس مارمرقس الإنجيلي ومؤسس كنيسة الإسكندرية استشهد سنة 68م.','MRK-1'),
 /* 9 Bashans */
 E(9,1,'Nativity of the Virgin Mary','ميلاد السيدة العذراء مريم','The birth of the Theotokos to Sts Joachim and Anna.','ميلاد والدة الإله من القديسين يواقيم وحنة.'),
 E(9,2,'Departure of Job the Righteous','نياحة أيوب الصديق','The righteous man who endured the loss of all he had and remained faithful.','الرجل البار الذي احتمل فقدان كل ما له وبقي أمينًا.','JOB-1'),
 E(9,7,'Departure of St Athanasius the Apostolic','نياحة القديس أثناسيوس الرسولي','St Athanasius, defender of the Nicene faith against Arianism, departed in 373 AD after five exiles.','القديس أثناسيوس حامي الإيمان النيقاوي ضد الأريوسية تنيّح سنة 373م بعد خمسة منافٍ.'),
 E(9,9,'Departure of St Helena the Empress','نياحة الملكة هيلانة','Mother of Constantine the Great, who found the Holy Cross in Jerusalem.','أم قسطنطين الكبير، التي وجدت الصليب المقدس في أورشليم.'),
 E(9,13,'Departure of St Arsenius','نياحة القديس أرسانيوس','Tutor of the emperor\u2019s sons who fled the palace to become a monk of Scetis.','معلّم أولاد الملك الذي هرب من القصر ليصير راهبًا في شيهيت.'),
 E(9,14,'Departure of St Pachomius','نياحة القديس باخوميوس','Father of communal (cenobitic) monasticism in Upper Egypt.','أب الرهبنة الجماعية (الشركة) في صعيد مصر.'),
 E(9,15,'Martyrdom of St Simon the Zealot','استشهاد القديس سمعان الغيور','One of the Twelve, martyred after preaching in many lands.','أحد الاثني عشر رسولًا، استشهد بعد التبشير في بلاد كثيرة.','MAT-10'),
 E(9,24,'Entry of the Lord into Egypt','عيد دخول السيد المسيح أرض مصر','The Holy Family fled Herod and entered Egypt, fulfilling the prophecy: "Out of Egypt I called My Son."','هربت العائلة المقدسة من هيرودس ودخلت أرض مصر تحقيقًا للنبوة: «من مصر دعوت ابني».','MAT-2'),
 E(9,25,'Martyrdom of St Colluthus the Physician','استشهاد القديس قلتة الطبيب','The physician-martyr of Antinoe, known as Abu Colta, who healed the sick freely.','الطبيب الشهيد من أنصنا، المعروف بأبو قلتة، شفى المرضى مجانًا.'),
 E(9,26,'Martyrdom of St Thomas the Apostle','استشهاد القديس توما الرسول','The apostle who confessed the risen Christ and preached as far as India.','الرسول الذي اعترف بالمسيح القائم وبشّر حتى الهند.','JHN-20'),
 E(9,29,'Departure of St Simon the Stylite','نياحة القديس سمعان العمودي','The ascetic who lived for decades on a pillar near Antioch in prayer.','الناسك الذي عاش عقودًا على عمود قرب أنطاكية في الصلاة.'),
 /* 10 Paona */
 E(10,3,'Departure of St Abraam, Bishop of Fayoum','نياحة القديس إبرام أسقف الفيوم','The bishop famed for giving everything he had to the poor.','الأسقف المشهور بعطائه كل ما عنده للفقراء.'),
 E(10,9,'Departure of Samuel the Prophet','نياحة صموئيل النبي','The prophet who anointed Saul and David as kings of Israel.','النبي الذي مسح شاول وداود ملكين على إسرائيل.','1SA-3'),
 E(10,12,'Feast of Archangel Michael','عيد رئيس الملائكة ميخائيل','The monthly commemoration of Archangel Michael, intercessor and protector of the Church.','التذكار الشهري لرئيس الملائكة ميخائيل، الشفيع وحامي الكنيسة.'),
 E(10,13,'Feast of St Gabriel the Archangel','عيد رئيس الملائكة غبريال','The archangel of the Annunciation, who announced the birth of Christ to the Virgin Mary.','رئيس الملائكة المبشر، الذي بشّر العذراء مريم بميلاد المسيح.','LUK-1'),
 E(10,15,'Return of the Relics of St Mark','عودة رفات القديس مارمرقس','The relics of St Mark were returned from Rome to Egypt in 1968.','عادت رفات القديس مارمرقس من روما إلى مصر سنة 1968م.'),
 E(10,16,'Departure of St Onuphrius the Anchorite','نياحة القديس أبو نفر السائح','The hermit of the desert whose life was recorded by St Paphnutius.','سائح البرية الذي سجّل القديس بفنوتيوس سيرته.'),
 E(10,20,'Departure of Elisha the Prophet','نياحة أليشع النبي','Disciple of Elijah, who received a double portion of his spirit.','تلميذ إيليا، الذي نال نصيب اثنين من روحه.','2KI-2'),
 E(10,24,'Martyrdom of St Moses the Black','استشهاد القديس موسى الأسود','St Moses the Strong, once a robber, became a monk of Scetis and was martyred refusing to resist his attackers.','القديس موسى القوي، الذي كان لصًا، صار راهبًا في شيهيت واستشهد رافضًا مقاومة مهاجميه.'),
 E(10,30,'Nativity of St John the Baptist','ميلاد القديس يوحنا المعمدان','The birth of the Forerunner to Zacharias and Elizabeth.','ميلاد السابق من زكريا وأليصابات.','LUK-1'),
 /* 11 Epip */
 E(11,2,'Departure of St Thaddaeus the Apostle','نياحة القديس تداوس الرسول','One of the Twelve, who preached in Edessa and Mesopotamia.','أحد الاثني عشر رسولًا، بشّر في الرها وما بين النهرين.','MAT-10'),
 E(11,3,'Departure of St Cyril of Alexandria','نياحة القديس كيرلس الكبير','The 24th Pope of Alexandria, pillar of the faith and defender of the title Theotokos.','البابا الرابع والعشرون للإسكندرية، عمود الإيمان والمدافع عن لقب والدة الإله.'),
 E(11,5,'Feast of the Apostles Peter and Paul','عيد الرسل بطرس وبولس','The martyrdom of the chief apostles Peter and Paul in Rome, concluding the Apostles\u2019 Fast.','استشهاد رئيسي الرسل بطرس وبولس في روما، وهو ختام صوم الرسل.','ACT-12'),
 E(11,7,'Departure of St Shenouda the Archimandrite','نياحة القديس شنودة رئيس المتوحدين','Father of the White Monastery and one of the greatest Coptic monastic leaders.','أب الدير الأبيض وأحد أعظم قادة الرهبنة القبطية.'),
 E(11,8,'Departure of St Bishoy','نياحة القديس بيشوي','The monk of Scetis famed for humility, whose monastery in Wadi El Natrun bears his name.','راهب شيهيت المشهور بالاتضاع، وديره بوادي النطرون يحمل اسمه.'),
 E(11,15,'Departure of St Ephrem the Syrian','نياحة القديس أفرام السرياني','The deacon-poet of Edessa, author of hymns and commentaries.','شماس الرها الشاعر، صاحب الترانيم والتفاسير.'),
 E(11,18,'Martyrdom of St James, Bishop of Jerusalem','استشهاد القديس يعقوب أسقف أورشليم','The brother of the Lord and first bishop of Jerusalem, author of the epistle of James.','أخو الرب وأول أسقف على أورشليم، وكاتب رسالة يعقوب.','JAS-1'),
 E(11,19,'Martyrdom of St Pantaleemon the Physician','استشهاد القديس بندلايمون الطبيب','The physician who healed in Christ\u2019s name and was martyred under Diocletian.','الطبيب الذي شفى باسم المسيح واستشهد في عهد دقلديانوس.'),
 E(11,23,'Martyrdom of St Marina','استشهاد القديسة مارينا','The young virgin-martyr of Antioch, steadfast under torture.','الفتاة البتول الشهيدة من أنطاكية، ثبتت أمام العذابات.'),
 E(11,24,'Martyrdom of St Abanoub','استشهاد القديس أبانوب','The child martyr of Nehisa, tortured and martyred at twelve years old.','الطفل الشهيد من نهيسا، عُذّب واستشهد وهو في الثانية عشرة.'),
 E(11,26,'Departure of St Joseph the Carpenter','نياحة القديس يوسف النجار','The righteous guardian of the Virgin Mary and the child Jesus.','حارس السيدة العذراء والطفل يسوع البار.','MAT-1'),
 E(11,28,'Departure of St Mary Magdalene','نياحة القديسة مريم المجدلية','The first witness of the Resurrection, who announced it to the apostles.','أول شاهدة على القيامة، التي بشّرت بها الرسل.','JHN-20'),
 /* 12 Mesra */
 E(12,7,'Annunciation to St Joachim of the Birth of the Virgin','بشارة القديس يواقيم بميلاد السيدة العذراء','The angel announced to Joachim that Anna would bear the Mother of God.','بشّر الملاك يواقيم بأن حنة ستلد والدة الإله.'),
 E(12,13,'Feast of the Transfiguration','عيد التجلي','The Lord Jesus was transfigured on Mount Tabor before Peter, James and John, and Moses and Elijah appeared with Him.','تجلى الرب يسوع على جبل طابور أمام بطرس ويعقوب ويوحنا، وظهر معه موسى وإيليا.','MAT-17'),
 E(12,16,'Assumption of the Body of the Virgin Mary','عيد صعود جسد السيدة العذراء','The body of the Virgin Mary was taken up to heaven, concluding her fast.','صُعد بجسد السيدة العذراء مريم إلى السماء، وهو ختام صومها.'),
 E(12,20,'Departure of the Seven Young Men of Ephesus','نياحة السبعة فتية بأفسس','The seven youths who slept in a cave for centuries and awoke as a sign of the resurrection.','الفتية السبعة الذين ناموا في مغارة قرونًا واستيقظوا علامة على القيامة.'),
 E(12,21,'Commemoration of the Virgin Mary','تذكار السيدة العذراء مريم','The monthly commemoration of the Theotokos, kept on the 21st of each Coptic month.','التذكار الشهري لوالدة الإله، يُحتفل به في الحادي والعشرين من كل شهر قبطي.','LUK-1'),
 E(12,22,'Departure of Micah the Prophet','نياحة ميخا النبي','The prophet who foretold that the ruler of Israel would come from Bethlehem.','النبي الذي تنبأ أن مدبّر إسرائيل سيخرج من بيت لحم.','MIC-5'),
 E(12,24,'Departure of St Takla Haymanot the Ethiopian','نياحة القديس تكلا هيمانوت الحبشي','The great monastic father of Ethiopia, remembered for long years of standing in prayer.','أب الرهبنة العظيم في الحبشة، المشهور بسنوات طويلة من الوقوف في الصلاة.'),
 E(12,28,'Commemoration of Abraham, Isaac and Jacob','تذكار إبراهيم وإسحاق ويعقوب','The patriarchs, fathers of the people of God and of the promise.','الآباء البطاركة، آباء شعب الله والوعد.','GEN-15'),
 E(12,30,'Departure of Malachi the Prophet','نياحة ملاخي النبي','The last of the Old Testament prophets, who foretold the coming of the Forerunner.','آخر أنبياء العهد القديم، تنبأ بمجيء السابق.','MAL-3'),
 /* 13 Nasie */
 E(13,1,'Departure of St Eutychus','نياحة القديس أوطيخوس','The disciple of St Paul who fell from a window during the sermon at Troas and was raised.','تلميذ القديس بولس الذي سقط من النافذة أثناء العظة في ترواس وأُقيم.','ACT-20'),
 E(13,2,'Departure of St Titus the Apostle','نياحة القديس تيطس الرسول','Disciple of St Paul and bishop of Crete, recipient of the epistle to Titus.','تلميذ القديس بولس وأسقف كريت، المرسلة إليه رسالة تيطس.','TIT-1'),
 E(13,3,'Feast of the Archangel Raphael','عيد رئيس الملائكة رافائيل','The archangel who accompanied Tobit and healed his father\u2019s eyes.','رئيس الملائكة الذي رافق طوبيا وشفى عيني أبيه.','TOB-12'),
 E(13,4,'Departure of St Poimen the Hermit','نياحة القديس بيمين المتوحد','The desert father whose sayings on humility and discernment guide monks to this day.','أب البرية الذي ما تزال أقواله في الاتضاع والإفراز ترشد الرهبان حتى اليوم.'),
 E(13,5,'Departure of St Barsoma the Naked','نياحة القديس برسوم العريان','The ascetic of Egypt who endured hardship with joy for Christ.','ناسك مصر الذي احتمل المشقات بفرح من أجل المسيح.'),
 E(13,5,'Departure of Amos the Prophet','نياحة عاموس النبي','The shepherd-prophet who called Israel to justice and mercy.','النبي الراعي الذي دعا إسرائيل إلى العدل والرحمة.','AMO-1'),
 E(13,6,'Thanksgiving to God (leap year)','شكر لله (في السنة الكبيسة)','The sixth day of Nasie, kept only in Coptic leap years, as a day of thanksgiving.','اليوم السادس من النسيء، يُحتفل به في السنوات القبطية الكبيسة فقط، يومًا للشكر.'),
];
export function synaxariumFor(month:number,day:number):SynaxariumEntry[]{return SYNAXARIUM.filter(e=>e.month===month&&e.day===day)}
export type SynaxariumCoverage={totalEntries:number;daysCovered:number;totalDays:number;leapYearTotalDays:number;perMonth:{month:number;entries:number;daysCovered:number;daysInMonth:number}[]};
/* Honest coverage of the curated selection above — not the full Synaxarium,
   which commemorates saints on every one of the 365/366 days. */
export function synaxariumCoverage():SynaxariumCoverage{
 const perMonth=Array.from({length:13},(_,i)=>i+1).map(month=>{
  const entries=SYNAXARIUM.filter(e=>e.month===month);
  return {month,entries:entries.length,daysCovered:new Set(entries.map(e=>e.day)).size,daysInMonth:month===13?5:30};
 });
 return {
  totalEntries:SYNAXARIUM.length,
  daysCovered:perMonth.reduce((n,m)=>n+m.daysCovered,0),
  totalDays:365,
  leapYearTotalDays:366,
  perMonth,
 };
}
