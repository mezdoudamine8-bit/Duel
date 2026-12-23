const C={Anime:'Naruto|Sasuke|Luffy|Zoro|Goku|Vegeta|Light Yagami|L Lawliet|Eren Jäger|Mikasa|Gon|Killua|Saitama|Détective Conan|Sailor Moon|Pikachu',
'Films et séries':'Harry Potter|Hermione Granger|Dark Vador|Yoda|Batman|Joker|Spider-Man|Iron Man|James Bond|Indiana Jones|Sherlock Holmes|Walter White|Jon Snow|Shrek|Simba|Elsa',
'Jeux vidéo':'Mario|Luigi|Sonic|Link|Zelda|Lara Croft|Kratos|Pac-Man|Donkey Kong|Master Chief|Geralt|Ezio',
Histoire:'Napoléon Bonaparte|Cléopâtre|Jules César|Albert Einstein|Marie Curie|Léonard de Vinci|Ibn Sina|Ibn Khaldoun|Émir Abdelkader|Gandhi|Nelson Mandela|Isaac Newton|Christophe Colomb|Jeanne d’Arc',
Sport:'Lionel Messi|Cristiano Ronaldo|Zinédine Zidane|Riyad Mahrez|Kylian Mbappé|Pelé|Maradona|Usain Bolt|Michael Jordan|Mohamed Ali|Serena Williams|Roger Federer|Hassiba Boulmerka'};
module.exports=Object.fromEntries(Object.entries(C).map(([k,v])=>[k,v.split('|')]));
