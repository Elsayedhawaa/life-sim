import { missingCountry } from './countries.js';
/* ============================================================================
   World Life 2.0 — Culturally Authentic Name & Identity Pools (18 Countries)
   Includes Arabic patronymic / family surname inheritance for Egypt, Saudi, UAE.
   ========================================================================== */

export const NAME_POOLS = {
  egy: {
    male: [
      'Karim', 'Mostafa', 'Omar', 'Youssef', 'Ahmed', 'Mahmoud', 'Tarek', 'Hassan',
      'Khaled', 'Ziad', 'Sherif', 'Amr', 'Marwan', 'Adham', 'Seif', 'hazem',
      'Ibrahim', 'Ramy', 'Hossam', 'Nader', 'Fady', 'Mina', 'Ali', 'Yehia'
    ].map(s => s[0].toUpperCase() + s.slice(1)),
    female: [
      'Nour', 'Salma', 'Yasmin', 'Mariam', 'Laila', 'Hana', 'Farida', 'Dina',
      'Malak', 'Nada', 'Reem', 'Sara', 'Amina', 'Zeina', 'Rania', 'Noha',
      'Heba', 'Mona', 'Aya', 'Habiba', 'Jana', 'Sandra', 'Dalida', 'Menna'
    ],
    family: [
      'El-Masry', 'Mahmoud', 'Abdelrahman', 'Mansour', 'El-Shafei', 'Hassan',
      'Soliman', 'Kamel', 'Nassar', 'El-Gendy', 'Zaki', 'Farouk', 'Badawy',
      'Ibrahim', 'Khalil', 'Radwan', 'Amer', 'Shawky', 'Salem', 'Fawzy'
    ]
  },
  sau: {
    male: [
      'Faisal', 'Abdullah', 'Fahad', 'Sultan', 'Mohammed', 'Salman', 'Khalid',
      'Turki', 'Saud', 'Nawaf', 'Bandar', 'Mishal', 'Badr', 'Yazeed', 'Ziad', 'Nasser'
    ],
    female: [
      'Noura', 'Maha', 'Reema', 'Lama', 'Sarah', 'Hessa', 'Aljohara', 'Jawaher',
      'Dana', 'Abeer', 'Najla', 'Latifa', 'Raghad', 'Deema', 'Munira', 'Asma'
    ],
    family: [
      'Al-Qahtani', 'Al-Otaibi', 'Al-Ghamdi', 'Al-Harbi', 'Al-Zahrani', 'Al-Dosari',
      'Al-Mutairi', 'Al-Shammari', 'Al-Subaie', 'Al-Anazi', 'Al-Shehri', 'Al-Rajhi'
    ]
  },
  uae: {
    male: [
      'Rashid', 'Hamdan', 'Zayed', 'Saeed', 'Majid', 'Khalifa', 'Mansoor',
      'Sultan', 'Obaid', 'Saif', 'Tariq', 'Marwan', 'Humaid', 'Nasser'
    ],
    female: [
      'Fatima', 'Mariam', 'Shamma', 'Maitha', 'Aisha', 'Hessa', 'Meera',
      'Amna', 'Alia', 'Salama', 'Mouza', 'Latifa', 'Noora', 'Khawla'
    ],
    family: [
      'Al-Maktoum', 'Al-Suwaidi', 'Al-Shamsi', 'Al-Nuaimi', 'Al-Mazrouei',
      'Al-Kaabi', 'Al-Ketbi', 'Al-Dhaheri', 'Al-Muhairi', 'Al-Falasi', 'Al-Marri'
    ]
  },
  gbr: {
    male: ['Oliver', 'Harry', 'George', 'Arthur', 'James', 'William', 'Thomas', 'Edward', 'Jack', 'Callum', 'Liam', 'Daniel'],
    female: ['Olivia', 'Amelia', 'Charlotte', 'Isla', 'Sophie', 'Emily', 'Grace', 'Freya', 'Eleanor', 'Hannah', 'Lucy', 'Clara'],
    family: ['Smith', 'Taylor', 'Bennett', 'Clarke', 'Wright', 'Walker', 'Robinson', 'Hall', 'Hughes', 'Ward', 'Turner', 'Fletcher']
  },
  usa: {
    male: ['Ethan', 'Lucas', 'Noah', 'Mason', 'Caleb', 'Nathan', 'Ryan', 'Marcus', 'Daniel', 'Cole', 'Evan', 'Julian'],
    female: ['Emma', 'Sophia', 'Maya', 'Claire', 'Ava', 'Natalie', 'Elena', 'Lauren', 'Rachel', 'Zoe', 'Audrey', 'Sadie'],
    family: ['Miller', 'Davis', 'Brooks', 'Carter', 'Mitchell', 'Parker', 'Collins', 'Morgan', 'Hayes', 'Reed', 'Foster', 'Bennett']
  },
  deu: {
    male: ['Lukas', 'Jonas', 'Maximilian', 'Felix', 'Leon', 'Paul', 'Moritz', 'Niklas', 'Tobias', 'Florian', 'Jan', 'Matthias'],
    female: ['Hannah', 'Lena', 'Anna', 'Laura', 'Clara', 'Marie', 'Johanna', 'Katharina', 'Sophie', 'Julia', 'Maja', 'Frida'],
    family: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Hoffmann', 'Richter', 'Klein', 'Bauer']
  },
  can: {
    male: ['Liam', 'Noah', 'Owen', 'Lucas', 'logan', 'Ethan', 'Gabriel', 'Felix', 'Connor', 'Aiden', 'Julien', 'Matteo'].map(s => s[0].toUpperCase() + s.slice(1)),
    female: ['Charlotte', 'Olivia', 'Emma', 'Chloe', 'Maya', 'Nora', 'Claire', 'Camille', 'isla', 'Ella', 'Zoe', 'Hannah'].map(s => s[0].toUpperCase() + s.slice(1)),
    family: ['Tremblay', 'Campbell', 'MacDonald', 'Roy', 'Fraser', 'Stewart', 'Morrison', 'Bouchard', 'Reid', 'pelletier', 'Ross', 'Scott'].map(s => s[0].toUpperCase() + s.slice(1))
  },
  aus: {
    male: ['Lachlan', 'Jack', 'Cooper', 'Liam', 'Oliver', 'Hamish', 'Flynn', 'Noah', 'Angus', 'Ethan'],
    female: ['Isla', 'Matilda', 'Ruby', 'Olivia', 'Chloe', 'Zoe', 'Mia', 'Sienna', 'Evie', 'Harper'],
    family: ['Kelly', 'O\'Connor', 'Mitchell', 'Murray', 'Anderson', 'king', 'Ryan', 'Walsh', 'byrne', 'Taylor'].map(s => s[0].toUpperCase() + s.slice(1))
  },
  nld: {
    male: ['Daan', 'Bram', 'Sem', 'Lars', 'Thijs', 'Luuk', 'Stijn', 'Ruben', 'Sven', 'Joost'],
    female: ['Emma', 'Julia', 'Tess', 'Sanne', 'Eva', 'Lotte', 'Fleur', 'Noa', 'Anne', 'Lieke'],
    family: ['De Jong', 'Jansen', 'De Vries', 'Van den Berg', 'Van Dijk', 'Bakker', 'Visser', 'Smit', 'Meijer', 'De Boer']
  },
  fra: {
    male: ['Gabriel', 'Louis', 'Raphaël', 'Jules', 'Lucas', 'Hugo', 'Arthur', 'Maxime', 'Théo', 'Antoine'],
    female: ['Louise', 'Jade', 'Emma', 'Camille', 'Manon', 'Léa', 'Chloé', 'Inès', 'Juliette', 'Margaux'],
    family: ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Moreau', 'Laurent', 'Simon', 'Lefebvre', 'Mercier', 'Fontaine']
  },
  jpn: {
    male: ['Haruto', 'Ren', 'Yuto', 'Sota', 'Kaito', 'Kenji', 'Daiki', 'Takumi', 'Riku', 'Hiroshi'],
    female: ['Yui', 'Hina', 'Aoi', 'Sakura', 'Mei', 'Rin', 'Mio', 'Haruka', 'Nanami', 'Ayaka'],
    family: ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato']
  },
  ita: {
    male: ['Leonardo', 'Lorenzo', 'Alessandro', 'Matteo', 'Andrea', 'Marco', 'Luca', 'Tommaso', 'Davide', 'Riccardo'],
    female: ['Sofia', 'Giulia', 'Aurora', 'Chiara', 'Martina', 'Alice', 'Giorgia', 'Beatrice', 'Francesca', 'Elena'],
    family: ['Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco']
  },
  sgp: {
    male: ['Wei Jie', 'Jun Hao', 'Zhi Wei', 'Ethan', 'Ryan', 'Arjun', 'Irfan', 'Darren', 'Marcus', 'Lucas'],
    female: ['Jia Yi', 'Xin Yi', 'Chloe', 'Rachel', 'Hui Min', 'Nurul', 'Ananya', 'Clarissa', 'Valerie', 'Mei Ling'],
    family: ['Tan', 'Lim', 'Lee', 'Ng', 'Ong', 'Wong', 'Goh', 'Chua', 'Chan', 'Koh']
  },
  bra: {
    male: ['Miguel', 'Rafael', 'Gabriel', 'Lucas', 'Mateus', 'Pedro', 'Guilherme', 'Bruno', 'Thiago', 'Caio'],
    female: ['Helena', 'Alice', 'Laura', 'Manuela', 'Beatriz', 'Camila', 'Júlia', 'Mariana', 'Luiza', 'Letícia'],
    family: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira', 'Lima', 'Costa']
  },
  ind: {
    male: ['Aarav', 'Rohan', 'Vikram', 'Aditya', 'Arjun', 'Kabir', 'Siddharth', 'Rahul', 'Nikhil', 'Pranav'],
    female: ['Ananya', 'Priya', 'Diya', 'Kavya', 'Meera', 'Ishita', 'Neha', 'Riya', 'Shreya', 'Aisha'],
    family: ['Sharma', 'Verma', 'Patel', 'Reddy', 'Nair', 'Gupta', 'Mehta', 'Joshi', 'Kulkarni', 'Iyer']
  },
  che: {
    male: ['Lukas', 'Jonas', 'Noah', 'Leon', 'Luca', 'Matteo', 'Elias', 'Jan', 'Simon', 'David', 'Fabian', 'Nico'],
    female: ['Mia', 'Emma', 'Sofia', 'Lena', 'Anna', 'Laura', 'Sara', 'Julia', 'Lea', 'Nina', 'Lara', 'Elena'],
    family: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Hoffmann', 'Brunner', 'Keller', 'Steiner']
  },
  swe: {
    male: ['Erik', 'Lars', 'Anders', 'Johan', 'Karl', 'Per', 'Nils', 'Gustav', 'Henrik', 'Oskar', 'Emil', 'Alexander'],
    female: ['Anna', 'Maria', 'Karin', 'Sara', 'Emma', 'Elin', 'Ida', 'Johanna', 'Sofia', 'Hanna', 'Lisa', 'Alice'],
    family: ['Johansson', 'Andersson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsson', 'Persson', 'Svensson', 'Gustafsson', 'Pettersson', 'Jonsson']
  },
  tur: {
    male: ['Mehmet', 'Mustafa', 'Ahmet', 'Ali', 'Emre', 'Burak', 'Deniz', 'Kerem', 'Mert', 'Onur', 'Serkan', 'Tolga'],
    female: ['Ayşe', 'Fatma', 'Zeynep', 'Elif', 'Merve', 'Selin', 'Deniz', 'Ece', 'Yasemin', 'Gamze', 'İrem', 'Derya'],
    family: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Doğan']
  }
};

export function pickFirstName(countryId, gender, rngFn, exclude = []) {
  const poolObj = NAME_POOLS[countryId] || NAME_POOLS[missingCountry()];
  const list = gender === 'f' ? poolObj.female : poolObj.male;
  const filtered = list.filter(n => !exclude.includes(n));
  const src = filtered.length ? filtered : list;
  return src[Math.floor(rngFn() * src.length)];
}

/* The family-name pick takes the same exclude list as the first-name pick,
   so a caller can keep a generated surname off a name already in the life
   (a first name, a full name already taken). With no exclude the draw is
   exactly the old one. */
export function pickFamilyName(countryId, rngFn, exclude = []) {
  const poolObj = NAME_POOLS[countryId] || NAME_POOLS[missingCountry()];
  const filtered = poolObj.family.filter(n => !exclude.includes(n));
  const src = filtered.length ? filtered : poolObj.family;
  return src[Math.floor(rngFn() * src.length)];
}

/* Wider first-name pools so a long life does not repeat a name among the people around the player. Added to the lists above; same cultural pools, no duplicates. */
const MORE_FIRST_NAMES = {
  egy: { male: ['Mohamed', 'Hesham', 'Wael', 'Islam', 'Essam', 'Samir', 'Magdy', 'Hany', 'Yasser', 'Ayman', 'Osama', 'Bassem', 'Mahmoud', 'Walid'], female: ['Aliaa', 'Shaimaa', 'Nermeen', 'Doaa', 'Eman', 'Hagar', 'Rasha', 'Sherine', 'Ghada', 'Mai', 'Yara', 'Lamia', 'Basma', 'Samar'] },
  sau: { male: ['Abdulaziz', 'Turki', 'Mansour', 'Hamad', 'Rakan', 'Meshari', 'Waleed', 'Talal', 'Fawaz', 'Majed', 'Ibrahim', 'Yousef', 'Hisham', 'Osama'], female: ['Nouf', 'Hanan', 'Shahd', 'Rahaf', 'Ghada', 'Mashael', 'Sara', 'Amal', 'Fai', 'Joud', 'Taghreed', 'Wejdan', 'Reem', 'Haifa'] },
  uae: { male: ['Ahmed', 'Abdulla', 'Khalid', 'Salem', 'Ali', 'Jassim', 'Yousef', 'Hazza', 'Mohammed', 'Ammar', 'Faris', 'Rashed', 'Suhail', 'Talal'], female: ['Shaikha', 'Sheikha', 'Moza', 'Ayesha', 'Reem', 'Noor', 'Dana', 'Hind', 'Salma', 'Fatima', 'Sana', 'Lubna', 'Maryam', 'Rouda'] },
  gbr: { male: ['Henry', 'Alfie', 'Charlie', 'Freddie', 'Archie', 'Joshua', 'Samuel', 'Benjamin', 'Ryan', 'Luke', 'Adam', 'Max', 'Rory', 'Finn'], female: ['Poppy', 'Ella', 'Evie', 'Millie', 'Florence', 'Ruby', 'Jessica', 'Phoebe', 'Rosie', 'Imogen', 'Holly', 'Erin', 'Megan', 'Alice'] },
  usa: { male: ['Jacob', 'Logan', 'Owen', 'Tyler', 'Austin', 'Jordan', 'Brandon', 'Dylan', 'Adam', 'Aaron', 'Henry', 'Wyatt', 'Carter', 'Jason'], female: ['Hannah', 'Olivia', 'Grace', 'Abigail', 'Samantha', 'Megan', 'Brooke', 'Savannah', 'Kayla', 'Paige', 'Allison', 'Morgan', 'Haley', 'Victoria'] },
  deu: { male: ['Ben', 'Elias', 'Finn', 'Henrik', 'Philipp', 'Sebastian', 'Stefan', 'Andreas', 'Michael', 'Thomas', 'Markus', 'Daniel', 'Fabian', 'Simon'], female: ['Emilia', 'Mia', 'Charlotte', 'Lea', 'Leonie', 'Nina', 'Sabine', 'Katja', 'Julia', 'Jana', 'Lisa', 'Franziska', 'Antonia', 'Greta'] },
  can: { male: ['Jacob', 'Nathan', 'Benjamin', 'Samuel', 'Thomas', 'William', 'Alexandre', 'Mathieu', 'Ryan', 'Dylan', 'Jack', 'Carter', 'Hunter', 'Cameron'], female: ['Sophie', 'Léa', 'Emily', 'Abigail', 'Sophia', 'Avery', 'Brooklyn', 'Madison', 'Jessica', 'Rachel', 'Alexis', 'Megan', 'Mia', 'Amelia'] },
  aus: { male: ['William', 'Thomas', 'Henry', 'James', 'Mitchell', 'Riley', 'Harrison', 'Jackson', 'Archie', 'Max', 'Hudson', 'Lincoln', 'Mason', 'Xavier'], female: ['Charlotte', 'Amelia', 'Ava', 'Grace', 'Emily', 'Lily', 'Georgia', 'Eliza', 'Poppy', 'Hannah', 'Sophie', 'Lucy', 'Willow', 'Ella'] },
  nld: { male: ['Jesse', 'Milan', 'Finn', 'Noah', 'Gijs', 'Jasper', 'Niels', 'Tim', 'Max', 'Mees', 'Pieter', 'Wouter', 'Hugo', 'Jelle'], female: ['Sophie', 'Mila', 'Saar', 'Anouk', 'Britt', 'Femke', 'Iris', 'Evi', 'Lisa', 'Maud', 'Roos', 'Sara', 'Yara', 'Zoë'] },
  fra: { male: ['Nathan', 'Paul', 'Adam', 'Tom', 'Léo', 'Clément', 'Alexandre', 'Mathis', 'Nicolas', 'Baptiste', 'Romain', 'Victor', 'Étienne', 'Pierre'], female: ['Alice', 'Lola', 'Zoé', 'Clara', 'Eva', 'Sarah', 'Anaïs', 'Mathilde', 'Pauline', 'Océane', 'Charlotte', 'Élodie', 'Lucie', 'Romane'] },
  jpn: { male: ['Minato', 'Yuki', 'Hayato', 'Sosuke', 'Kosuke', 'Shota', 'Ryota', 'Naoki', 'Takeshi', 'Yusuke', 'Tatsuya', 'Masato', 'Hideki', 'Satoshi'], female: ['Yuna', 'Miyu', 'Akari', 'Riko', 'Misaki', 'Haruna', 'Saki', 'Emi', 'Kaori', 'Natsuki', 'Ayumi', 'Chihiro', 'Noriko', 'Mayu'] },
  ita: { male: ['Francesco', 'Giovanni', 'Antonio', 'Stefano', 'Simone', 'Federico', 'Edoardo', 'Gabriele', 'Nicola', 'Alberto', 'Giacomo', 'Emanuele', 'Daniele', 'Fabio'], female: ['Ginevra', 'Greta', 'Emma', 'Camilla', 'Silvia', 'Valentina', 'Federica', 'Paola', 'Serena', 'Noemi', 'Arianna', 'Veronica', 'Elisa', 'Ilaria'] },
  sgp: { male: ['Wei Ming', 'Kai Xiang', 'Jia Hao', 'Daniel', 'Aaron', 'Rizwan', 'Hafiz', 'Vikram', 'Kevin', 'Brandon', 'Jun Jie', 'Zhi Xuan', 'Ravi', 'Haziq'], female: ['Shi Hui', 'Pei Shan', 'Priya', 'Siti', 'Aisyah', 'Rebecca', 'Michelle', 'Jessica', 'Wen Xin', 'Li Ting', 'Divya', 'Farah', 'Natalie', 'Shu Ling'] },
  bra: { male: ['Davi', 'Arthur', 'Bernardo', 'Heitor', 'Gustavo', 'Felipe', 'Leonardo', 'Enzo', 'Samuel', 'Rodrigo', 'Eduardo', 'Vinícius', 'Henrique', 'Leandro'], female: ['Sophia', 'Isabella', 'Valentina', 'Giovanna', 'Maria Eduarda', 'Lívia', 'Rafaela', 'Larissa', 'Fernanda', 'Gabriela', 'Amanda', 'Isadora', 'Bianca', 'Carolina'] },
  ind: { male: ['Vivaan', 'Ishaan', 'Krishna', 'Ayaan', 'Dev', 'Harsh', 'Karan', 'Manish', 'Sanjay', 'Amit', 'Varun', 'Yash', 'Tarun', 'Gaurav'], female: ['Saanvi', 'Aadhya', 'Anika', 'Pooja', 'Sneha', 'Kritika', 'Tanvi', 'Nisha', 'Swati', 'Divya', 'Anjali', 'Radhika', 'Simran', 'Lakshmi'] },
  che: { male: ['Livio', 'Nils', 'Samuel', 'Tim', 'Robin', 'Dario', 'Marco', 'Reto', 'Beat', 'Andrin', 'Silvan', 'Pascal', 'Gian', 'Joel'], female: ['Alina', 'Noemi', 'Livia', 'Selina', 'Jana', 'Céline', 'Chiara', 'Michelle', 'Fiona', 'Larissa', 'Sandra', 'Aline', 'Elin', 'Seraina'] },
  swe: { male: ['William', 'Hugo', 'Axel', 'Viktor', 'Filip', 'Mattias', 'Fredrik', 'Magnus', 'Jonas', 'Stefan', 'Sven', 'Olof', 'Daniel', 'Isak'], female: ['Astrid', 'Wilma', 'Linnéa', 'Maja', 'Ebba', 'Elsa', 'Frida', 'Sofie', 'Malin', 'Helena', 'Cecilia', 'Josefin', 'Emelie', 'Klara'] },
  tur: { male: ['Yusuf', 'Hasan', 'Hüseyin', 'Ömer', 'Cem', 'Barış', 'Kaan', 'Berk', 'Murat', 'Volkan', 'Can', 'Furkan', 'Eren', 'Cihan'], female: ['Büşra', 'Esra', 'Hatice', 'Melike', 'Sevgi', 'Pınar', 'Dilara', 'Buse', 'Ceren', 'Nur', 'Seda', 'Ebru', 'Aylin', 'Sibel'] }
};
for (const [cid, g] of Object.entries(MORE_FIRST_NAMES)) {
  const pool = NAME_POOLS[cid];
  if (!pool) continue;
  for (const sex of ['male', 'female']) for (const n of g[sex]) if (!pool[sex].includes(n)) pool[sex].push(n);
}

/* A full name never repeats itself: no Mitchell Mitchell. */
export function pickFullName(countryId, gender, rngFn) {
  const first = pickFirstName(countryId, gender, rngFn);
  let family = pickFamilyName(countryId, rngFn);
  if (family.toLowerCase() === first.toLowerCase()) family = pickFamilyName(countryId, rngFn, [first]);
  return `${first} ${family}`;
}
