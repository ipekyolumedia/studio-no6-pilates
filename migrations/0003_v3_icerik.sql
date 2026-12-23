-- v3: ders paketleri, stüdyo görselleri, gerçek Google yorumları
ALTER TABLE reviews ADD COLUMN photo TEXT;
ALTER TABLE reviews ADD COLUMN images TEXT NOT NULL DEFAULT '[]';
DELETE FROM lessons;
DELETE FROM lesson_categories;
INSERT INTO lesson_categories (name, description, image, sort) VALUES
('Reformer Pilates', 'Özel olarak tasarlanmış yaylı ve hareketli bir platform üzerinde gerçekleştirilen Reformer Pilates, vücudu hem güçlendirir hem de uzatır. Yayların sağladığı direnç sayesinde derin kas grupları aktive olurken eklemlere binen yük minimuma iner. Duruş bozukluklarını düzeltmek, esnekliği artırmak ve daha sıkı, dengeli bir görünüme kavuşmak için her seviyeye uygun etkili bir antrenman sunar.', '/assets/studio/p-reformer.jpg', 1),
('Cadillac Pilates', 'Pilates ekipmanlarının en kapsamlısı olan Cadillac (Trapeze Table), yerçekimine karşı çalışmanıza olanak tanıyan özel yaylar ve barlarla donatılmıştır. Omurga esnekliğini artırmak, kas dengesizliklerini gidermek ve rehabilitasyon süreçlerini desteklemek için idealdir. İleri seviye akrobatik hareketlerden nazik esneme egzersizlerine kadar geniş bir yelpaze sunarak bedeninizi tamamen yeniden şekillendirir.', '/assets/studio/p-cadillac.jpg', 2),
('Chair Pilates', 'Kompakt yapısına rağmen oldukça güçlü bir direnç sağlayan Chair, özellikle denge, koordinasyon ve alt vücut kuvvetini geliştirmek için tasarlanmıştır. Günlük hayattaki hareket kalıplarını destekleyen bu ders, core (merkez) bölgesini yoğun bir şekilde çalıştırırken bacak ve kol kaslarını belirginleştirir. Antrenmanlarına dinamizm ve ekstra bir meydan okuma katmak isteyenler için harika bir seçenektir.', '/assets/studio/p-chair.jpg', 3),
('Mat Pilates', 'Herhangi bir ekipman gerektirmeden, yalnızca kendi vücut ağırlığınızı kullanarak yapılan klasik ve temel pilates disiplinidir. Doğru nefes teknikleri ile zihin-beden bağlantısını güçlendirir, omurga sağlığını destekler ve merkez bölgesini (core) derinlemesine aktive eder. Kontrol, akıcılık ve konsantrasyon odaklı bu ders, temel pilates prensiplerini en saf haliyle deneyimlemek isteyenler için idealdir.', '/assets/studio/p-mat.jpg', 4),
('Pilates Sculpt', 'Klasik pilatesin zarafetini ve kontrolünü, hafif ağırlıklar, direnç bantları ve daha yüksek tempolu akışlarla birleştiren enerjik bir derstir. Kalp atış hızını artırarak yağ yakımını desteklerken, kas dayanıklılığını ve belirginliğini üst seviyeye taşır. Güçlenmek, ter atmak ve hem bedenen hem zihnen canlanmak isteyenler için dinamik bir antrenman deneyimi sunar.', '/assets/studio/p-sculpt.jpg', 5),
('Fonksiyonel Antrenman', 'Günlük yaşamda yaptığınız itme, çekme, çömelme ve uzanma gibi temel hareketleri daha güçlü, güvenli ve ağrısız hale getirmeyi amaçlar. Tek bir kas grubu yerine tüm vücudu bir bütün olarak çalıştıran bu ders; denge, çeviklik, dayanıklılık ve kuvveti aynı anda geliştirir. Vücut kondisyonunu artırmak ve daha enerjik bir yaşam sürmek isteyen herkes için uygundur.', '/assets/studio/p-fonksiyonel.jpg', 6),
('Hamile Pilatesi', 'Anne adaylarının bu özel ve hassas dönemlerini daha konforlu, sağlıklı ve ağrısız geçirmeleri için özel olarak planlanmıştır. Değişen vücut ağırlık merkezine uyum sağlamaya, pelvik taban kaslarını güçlendirmeye ve bel-sırt ağrılarını hafifletmeye odaklanır. Doğru nefes çalışmaları ile doğuma fiziksel ve zihinsel olarak hazırlanmanıza, doğum sonrası ise çok daha hızlı toparlanmanıza destek olur.', '/assets/studio/p-hamile.jpg', 7),
('Online Ders', 'Stüdyo No 6 kalitesini ve uzman eğitmen desteğini evinizin konforuna taşıyın. Canlı ve interaktif olarak gerçekleşen online derslerimizde, eğitmenlerimiz hareket formlarınızı anlık olarak takip eder ve size özel yönlendirmeler yapar. Zaman veya mekân sınırı olmadan, düzenli egzersiz alışkanlığınızı sürdürmek ve hedeflerinize ulaşmak için esnek ve etkili bir çözüm sunar.', '/assets/studio/p-online.jpg', 8);
DELETE FROM gallery;
INSERT INTO gallery (image, caption, sort) VALUES
('/assets/studio/g01.jpg', 'Reformer salonu', 1),
('/assets/studio/g02.jpg', 'Cadillac', 2),
('/assets/studio/g03.jpg', 'Stüdyo girişi', 3),
('/assets/studio/g04.jpg', 'Reformer yayları', 4),
('/assets/studio/g05.jpg', 'Fonksiyonel antrenman', 5),
('/assets/studio/g06.jpg', 'Chair', 6),
('/assets/studio/g07.jpg', 'Reformer ve cadillac salonu', 7),
('/assets/studio/g08.jpg', 'Pilates ring', 8),
('/assets/studio/g09.jpg', 'Hoş geldiniz', 9),
('/assets/studio/g10.jpg', 'Cadillac salonu', 10),
('/assets/studio/g11.jpg', 'Reformer', 11),
('/assets/studio/g12.jpg', 'Ayna duvarı', 12),
('/assets/studio/g13.jpg', 'Chair dersleri', 13),
('/assets/studio/g14.jpg', 'Teras antrenmanı', 14),
('/assets/studio/g15.jpg', 'Kule ve aksesuarlar', 15),
('/assets/studio/g16.jpg', 'Mat salonu', 16),
('/assets/studio/g17.jpg', 'Ders sonrası kahve', 17),
('/assets/studio/g18.jpg', 'Cadillac detayı', 18),
('/assets/studio/g19.jpg', 'Sertifikalarımız', 19),
('/assets/studio/g20.jpg', 'Reformer salonu', 20),
('/assets/studio/g21.jpg', 'Teras', 21),
('/assets/studio/g22.jpg', 'Mat ekipmanları', 22);
DELETE FROM reviews;
INSERT INTO reviews (author, rating, text, date, photo, images, sort) VALUES
('Gülfem ERTAŞ', 5, 'Bu Pilates stüdyosunda 4. yılıma girdim ve hâlâ aynı keyifle devam ediyorum. ❤️ Şerife hocamı çok seviyorum. İşinde çok çok iyi olmasının yanı sıra, insan olarak da bir o kadar güzel biri. 🥰 Her hareketin hakkını vererek yaptırıyor, sizi sürekli takip ediyor ve en küçük detayı bile atlamıyor. Üstelik grup dersi yapmamıza  rağmen. İşini gerçekten hakkıyla ve severek yapan insanlardan. Umarım o hep aynı tutkuyla yapmaya devam eder, biz de uzun yıllar öğrencisi olmaya devam ederiz. ❤️', '2 ay önce', '/assets/studio/rv-2.jpg', '[]', 1),
('Selma Altan Çelik', 5, '1 yıla yakındır Plates dersleri aldığım stüdyo ve çok memnunum. Bir çok hoca var ve her biri kesinlikle çok iyi. Duygu hoca ve Şerife hoca rehberliğinde guruplarda dersler alabilir ve hem vücudunuza hem ruhunuza hemde sosyal hayatınıza yatırım yapabilirsiniz. Ayrıca kadın girişimci olması da takdire şayan bir özelliği. Ben şu anda Cansu hocayla çalışıyorum ve kesinlikle tavsiye ediyorum.', 'bir yıl önce', '/assets/studio/rv-1.jpg', '["/assets/studio/rvp-1.jpg", "/assets/studio/rvp-2.jpg", "/assets/studio/rvp-3.jpg", "/assets/studio/rvp-4.jpg"]', 2),
('Burçin Öztürk', 5, '5 yıldan sonrasını sayamadığım pilates derslerimin nasıl verimli, nasıl keyifli geçtiğini söylemem bir yana dursun, edindiğim dostluk, ve haftada 3 gittiğim ve her gününü iple çektiğim bir aktivite benim için. Alanında uzman olan Şerife ve Duygu hocalarımın yanı sıra, özenle seçerek aldıkları diğer  eğitmenler de 5 yıldızı fazlasıyla hakediyorlar. Söylediğim gibi gerçekten 5 yılı aşkın pilates derslerimde hala ilk defa yaptığım hareketlerin olması, eğitmenim Şerife Ünlü’nün kendini hep geliştirdiğini gösreriyor. Stüdyono6 pilates anlatılmaz yaşanır🫶🏻', '2 ay önce', '/assets/studio/rv-3.jpg', '[]', 3),
('Seda Çiçek', 5, 'İki senedir devam etmekte olduğum pilates stüdyosu. Hocam Şerife Hanım, sürekli kendini yenileyen, güler yüzlü muhteşem bir insan. Yoğun iş tempomun içinde çok kısıtlı bir zaman dilimine sığdırmaya gayret ediyorum ancak yaptım fedakarlığa fazlasıyla değiyor.Herkese %100 tavsiye ediyorum.', 'bir ay önce', '/assets/studio/rv-4.jpg', '[]', 4),
('Melis Dursun', 5, 'Üç senelik deneyimle söylüyorum ki 10 yıldız olsa 10 yıldız veririm. Başta Şerife hoca (<3) olmak üzere tüm hocalar alanlarında çok bilgili ve ozverilidir. Hiç düşünmeden kendinizi hocalara emanet edebilirsiniz. Derse gelmişsiniz bir bakmışsınız hocanız bu hafta şunu bunu çalışacağız der sizin için önceden düşündüğü hareket, alet neyse size onu yaptirir asla aynı hareketleri tekrarlamaz bedeniniz için ne gerekliyse düşünüp onu yaptırır. Hayvansever ve sıcakkanlı olmaları da cabasi. Biz kendilerinden o kadar memnunduk ki taşınırken yeni evimizi stüdyoya yakınlığına göre seçtik o derece :) Bir süredir ara verdik bebeğimiz oldu ama fırsat bulur bulmaz geri dönmek istiyoruz :)', '5 ay önce', '/assets/studio/rv-5.jpg', '[]', 5);
UPDATE schedule SET lesson = 'Cadillac Pilates' WHERE lesson = 'Cadillac';
UPDATE schedule SET lesson = 'Chair Pilates' WHERE lesson = 'Chair';
INSERT INTO schedule (day, time, lesson, instructor, sort) VALUES ('Salı', '18:00', 'Pilates Sculpt', '', 13), ('Perşembe', '11:00', 'Hamile Pilatesi', '', 14), ('Cumartesi', '10:00', 'Online Ders', '', 15);
UPDATE settings SET value = json_set(value, '$.google_reviews_url', 'https://www.google.com/maps/place/Studio+No+6+Pilates/@39.832099,32.698612,17z/data=!4m8!3m7!1s0x14d33fe7271f5d45:0x10277ce00749069d!8m2!3d39.832098!4d32.6986122!9m1!1b1!16s%2Fg%2F11r_n4lc5y?hl=tr', '$.google_rating', '4,9', '$.google_count', '48') WHERE key = 'contact';
