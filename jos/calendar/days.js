/* Every built-in special day, shared by the Calendar and the home page.
   Big days (true) throw the party automatically. The really big ones also get a teaser line (TEASE). */
(function () {
  /* Easter Sunday (the standard computus for our calendar) */
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
        i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  /* the nth weekday of a month: wd 0 = Sunday ... 6 = Saturday; n = -1 means the last one */
  function nthDay(y, mo, wd, n) {
    if (n > 0) { var d = new Date(y, mo, 1); while (d.getDay() !== wd) d = addDays(d, 1); return addDays(d, 7 * (n - 1)); }
    var last = new Date(y, mo + 1, 0); while (last.getDay() !== wd) last = addDays(last, -1); return last;
  }

  /* famous birthdays (b), things that happened (h) and fun days (f): [month, day, emoji, name, kind] */
  var FIXED = [
    [1,4,'⠿','Louis Braille born (1809)','b'], [1,9,'📱','First iPhone shown (2007)','h'], [1,10,'🚇','London Underground opens (1863)','h'],
    [1,15,'✊','Martin Luther King Jr born (1929)','b'], [1,17,'⚡','Benjamin Franklin born (1706)','b'], [1,27,'🎼','Mozart born (1756)','b'],
    [2,2,'🦫','Groundhog Day','f'], [2,7,'📖','Charles Dickens born (1812)','b'], [2,11,'💡','Thomas Edison born (1847)','b'],
    [2,12,'🎩','Abraham Lincoln born (1809)','b'], [2,12,'🐢','Charles Darwin born (1809)','b'], [2,15,'🔭','Galileo born (1564)','b'],
    [2,22,'🇺🇸','George Washington born (1732)','b'],
    [3,3,'☎️','Alexander Graham Bell born in Edinburgh (1847)','b'], [3,4,'🌉','Forth Bridge opens (1890)','h'], [3,6,'🗿','Michelangelo born (1475)','b'],
    [3,8,'👩','International Women\'s Day','f'], [3,10,'📞','First telephone call (1876)','h'], [3,12,'🌐','Idea for the World Wide Web (1989)','h'],
    [3,14,'🧠','Albert Einstein born (1879)','b'], [3,21,'🎹','Bach born (1685)','b'], [3,22,'💧','World Water Day','f'],
    [3,30,'🌻','Vincent van Gogh born (1853)','b'], [3,31,'🗼','Eiffel Tower opens (1889)','h'],
    [4,6,'📜','Declaration of Arbroath (1320)','h'], [4,12,'🚀','Yuri Gagarin: first person in space (1961)','h'], [4,15,'🚢','Titanic sinks (1912)','h'],
    [4,15,'🎨','Leonardo da Vinci born (1452)','b'], [4,21,'👑','Queen Elizabeth II born (1926)','b'], [4,23,'🎭','William Shakespeare born (1564)','b'],
    [4,24,'🔭','Hubble Space Telescope launched (1990)','h'],
    [5,6,'🏃','First mile run in under 4 minutes (1954)','h'], [5,12,'🏥','Florence Nightingale born (1820)','b'], [5,17,'⛏️','Minecraft first comes out (2009)','h'],
    [5,29,'🏔️','First people on top of Everest (1953)','h'], [5,29,'🇺🇸','John F. Kennedy born (1917)','b'],
    [6,5,'🌳','World Environment Day','f'], [6,6,'⚓','D-Day landings (1944)','h'], [6,8,'🐋','World Oceans Day','f'],
    [6,15,'📜','Magna Carta sealed (1215)','h'], [6,18,'👩‍🚀','Sally Ride: first American woman in space (1983)','h'],
    [6,24,'⚔️','Battle of Bannockburn (1314)','h'], [6,27,'🤟','Helen Keller born (1880)','b'],
    [7,5,'🐑','Dolly the sheep is born in Scotland (1996)','h'], [7,10,'⚡','Nikola Tesla born (1856)','b'], [7,18,'🕊️','Nelson Mandela born (1918)','b'],
    [7,20,'🌕','First people walk on the Moon (1969)','h'], [7,24,'✈️','Amelia Earhart born (1897)','b'], [7,30,'🚗','Henry Ford born (1863)','b'],
    [8,5,'👨‍🚀','Neil Armstrong born (1930)','b'], [8,6,'🧫','Alexander Fleming born (1881)','b'], [8,6,'🌐','First website goes public (1991)','h'],
    [8,15,'🎖️','Napoleon born (1769)','b'], [8,19,'✈️','Orville Wright born (1871)','b'], [8,28,'🗣️','"I have a dream" speech (1963)','h'],
    [9,2,'🔥','Great Fire of London starts (1666)','h'], [9,4,'🔍','Google is started (1998)','h'], [9,15,'🕵️','Agatha Christie born (1890)','b'],
    [9,19,'🏴‍☠️','Talk Like a Pirate Day','f'], [9,28,'🧪','Penicillin discovered (1928)','h'],
    [10,4,'🛰️','Sputnik: first satellite (1957)','h'], [10,4,'🐾','World Animal Day','f'], [10,9,'🎸','John Lennon born (1940)','b'],
    [10,12,'⛵','Columbus reaches the Americas (1492)','h'], [10,16,'🍎','World Food Day','f'], [10,28,'🗽','Statue of Liberty opens (1886)','h'],
    [11,4,'🏺','Tutankhamun\'s tomb found (1922)','h'], [11,7,'☢️','Marie Curie born (1867)','b'], [11,9,'🧱','Berlin Wall comes down (1989)','h'],
    [11,13,'🏝️','Robert Louis Stevenson born (1850)','b'], [11,13,'💛','World Kindness Day','f'], [11,18,'⛏️','Minecraft 1.0 comes out (2011)','h'],
    [11,24,'🐒','Darwin\'s Origin of Species published (1859)','h'], [11,30,'🛶','Mark Twain born (1835)','b'], [11,30,'🎩','Winston Churchill born (1874)','b'],
    [12,1,'🚌','Rosa Parks stays in her bus seat (1955)','h'], [12,5,'🐭','Walt Disney born (1901)','b'], [12,10,'🏅','Nobel Prize Day','f'],
    [12,14,'🐧','Amundsen reaches the South Pole (1911)','h'], [12,16,'🎻','Beethoven born (1770)','b'], [12,17,'🛩️','Wright brothers\' first flight (1903)','h'],
    [12,25,'🍎','Isaac Newton born (1642)','b'], [12,25,'🔭','James Webb Space Telescope launched (2021)','h'], [12,27,'🔬','Louis Pasteur born (1822)','b']
  ];
  var CNY = { 2024: [1, 10], 2025: [0, 29], 2026: [1, 17], 2027: [1, 6], 2028: [0, 26], 2029: [1, 13], 2030: [1, 3] };

  /* every special day in a year: [date, emoji, name, big?] */
  function specialDays(y) {
    var E = easter(y), list = [
      [new Date(y, 0, 1), '🎆', "New Year's Day", true],
      [new Date(y, 0, 25), '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'Burns Night'],
      [new Date(y, 1, 14), '💘', "Valentine's Day", true],
      [addDays(E, -47), '🥞', 'Pancake Day'],
      [new Date(y, 2, 1), '🏴󠁧󠁢󠁷󠁬󠁳󠁿', "St David's Day"],
      [new Date(y, 2, 14), '🥧', 'Pi Day (3.14)'],
      [new Date(y, 2, 17), '☘️', "St Patrick's Day"],
      [addDays(E, -21), '💐', "Mother's Day"],
      [new Date(y, 3, 1), '🤡', "April Fools' Day"],
      [addDays(E, -2), '✝️', 'Good Friday'],
      [E, '🐣', 'Easter Sunday', true],
      [addDays(E, 1), '🐰', 'Easter Monday'],
      [new Date(y, 3, 22), '🌍', 'Earth Day'],
      [new Date(y, 3, 23), '🏴󠁧󠁢󠁥󠁮󠁧󠁿', "St George's Day"],
      [new Date(y, 4, 4), '🌌', 'Star Wars Day'],
      [nthDay(y, 5, 0, 3), '👔', "Father's Day"],
      [new Date(y, 5, 21), '☀️', 'Longest day'],
      [new Date(y, 6, 4), '🇺🇸', 'Independence Day (USA)', true],
      [new Date(y, 9, 31), '🎃', 'Halloween', true],
      [new Date(y, 10, 5), '🎇', 'Bonfire Night (Gunpowder Plot)', true],
      [new Date(y, 10, 11), '🌺', 'Remembrance Day'],
      [nthDay(y, 10, 0, 2), '🌺', 'Remembrance Sunday'],
      [nthDay(y, 10, 4, 4), '🦃', 'Thanksgiving (USA)', true],
      [new Date(y, 10, 30), '🏴󠁧󠁢󠁳󠁣󠁴󠁿', "St Andrew's Day"],
      [new Date(y, 11, 21), '🌙', 'Shortest day'],
      [new Date(y, 11, 24), '🎅', 'Christmas Eve', true],
      [new Date(y, 11, 25), '🎄', 'Christmas Day', true],
      [new Date(y, 11, 26), '🎁', 'Boxing Day'],
      [new Date(y, 11, 31), '🥳', 'Hogmanay', true]
    ];
    if (CNY[y]) list.push([new Date(y, CNY[y][0], CNY[y][1]), '🐉', 'Chinese New Year']);
    if (new Date(y, 1, 29).getMonth() === 1) list.push([new Date(y, 1, 29), '🐸', 'Leap Day (only every 4 years!)']);
    FIXED.forEach(function (f) { list.push([new Date(y, f[0] - 1, f[1]), f[2], f[3], false, f[4]]); });
    return list;
  }

  /* the really big days: a little teaser under "It's ...!" (Jos and Dad's list, 16 Dec 2026) */
  var TEASE = {
    "New Year's Day": 'A whole new year to build amazing things!',
    "Valentine's Day": 'Love is in the air!',
    'Easter Sunday': 'The Easter Bunny has been! Go and find those eggs!',
    'Independence Day (USA)': 'Fireworks tonight!',
    'Halloween': 'Trick or treat! The ghosts come out tonight!',
    'Thanksgiving (USA)': 'Time for turkey and pumpkin pie!',
    'Christmas Eve': 'Santa is coming tonight!',
    'Christmas Day': 'Santa has been! Go and look under the tree!',
    'Hogmanay': 'The New Year is coming at midnight!'
  };

  /* today's big days, ready for the party */
  function bigToday(t) {
    t = t || new Date();
    return specialDays(t.getFullYear()).filter(function (s) {
      return s[3] && s[0].getMonth() === t.getMonth() && s[0].getDate() === t.getDate();
    }).map(function (s) { return { emoji: s[1], name: s[2], tease: TEASE[s[2]] || '' }; });
  }

  window.CalDays = { easter: easter, addDays: addDays, nthDay: nthDay, specialDays: specialDays, TEASE: TEASE, bigToday: bigToday };
})();
