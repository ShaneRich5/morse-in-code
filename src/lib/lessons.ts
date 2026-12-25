export interface Lesson {
  chars: [string, string];
  fact: string;
}

/**
 * Two characters at a time, in an order that makes real words possible early:
 * by lesson 4 you can read SOS, MOON and MINT.
 */
export const LESSONS: Lesson[] = [
  {
    chars: ['E', 'T'],
    fact: 'The two most common letters in English got the two shortest codes: one dot and one dash.',
  },
  {
    chars: ['A', 'N'],
    fact: 'Mirror images. Play one backwards and you hear the other.',
  },
  {
    chars: ['I', 'M'],
    fact: 'Two dots and two dashes. With E and T, that’s every code of one or two matching marks.',
  },
  {
    chars: ['S', 'O'],
    fact: 'SOS doesn’t stand for anything. It was picked because three short, three long, three short is so hard to mistake.',
  },
  {
    chars: ['R', 'D'],
    fact: 'Operators sent a lone R to say “received”. Read aloud in the old phonetic alphabet, R is “Roger”.',
  },
  {
    chars: ['H', 'L'],
    fact: 'H is four dots. Eight dots in a row means “I made a mistake, ignore that last word”.',
  },
  {
    chars: ['U', 'C'],
    fact: 'U in a message is short for “you”. Operators were writing that way a century before texting.',
  },
  {
    chars: ['G', 'W'],
    fact: '“What hath God wrought” opened the Washington to Baltimore telegraph line in 1844.',
  },
  {
    chars: ['F', 'Y'],
    fact: 'Y ties with J and Q as the longest letter: 13 dots’ worth of time, against one for E.',
  },
  {
    chars: ['K', 'P'],
    fact: 'A lone K hands over the conversation: “go ahead, your turn”.',
  },
  {
    chars: ['B', 'V'],
    fact: 'V has the rhythm of the opening of Beethoven’s Fifth. The wartime BBC used it to signal V for victory.',
  },
  {
    chars: ['J', 'X'],
    fact: 'J is a dot and three dashes. Add one more dash and you get the digit 1.',
  },
  {
    chars: ['Q', 'Z'],
    fact: 'CQ calls anyone who can hear it. Say it aloud: “seek you”.',
  },
  {
    chars: ['1', '2'],
    fact: 'Every digit is five marks long. From 1 to 5, count the dots at the front.',
  },
  {
    chars: ['3', '4'],
    fact: '3 is three dots, then two dashes. 4 is four dots, then one.',
  },
  {
    chars: ['5', '6'],
    fact: '5 is all dots. After that the count flips, and you count the dashes at the front.',
  },
  {
    chars: ['7', '8'],
    fact: '88 at the end of a message means “love and kisses”.',
  },
  {
    chars: ['9', '0'],
    fact: '0 is five dashes. Nothing among the letters and digits takes longer to send.',
  },
  {
    chars: ['?', '.'],
    fact: 'A question mark on its own means “say that again”.',
  },
  {
    chars: [',', '@'],
    fact: '@ joined Morse in 2004 so that people could send email addresses. It’s A and C run together.',
  },
];

/** Every character taught up to and including a lesson. */
export const charsThrough = (index: number): string[] =>
  LESSONS.slice(0, index + 1).flatMap((lesson) => lesson.chars);

const WORDS = `
AT TEA EAT ATE TAN TEN NET ANT NEAT TEEN MEAT TEAM MAN MEN TIME ITEM MINT MAIN
MINE NAME TAME MATE TIN TIE AIM ME IT IN AN AM MEET ANIME SOS SO TO NO ON MOON
SOON SON SIT SAT SET SEA SEAT STOP MOST NOON NOTE TONE STONE EAST NEST MIST
NOSE SAME SOME TOAST STEAM ROAD RED READ DOOR ROOM STAR RAIN TRAIN DREAM ORDER
STORM RADIO TREE DOT SEND STAND SAND TIDE SIDE DATE NEAR DEAR RIDE HELLO HELP
HOME HAND HEAR HEARD LAND LINE LIGHT HILL TALL SHIP SHORE HOLD LISTEN LETTER
SMALL ISLAND OLD LONG THE THAT THIS THEN OTHER HER HIS SHE HE CODE CALL COLD
CLOUD OUR OUT SOUTH SOUND CUT CUTE SCHOOL MUSIC COAST LUNCH CAN COULD GOOD GO
WATER WIND WAVE WARM WORLD WORD WHO WHAT WE WITH NOW SLOW SIGNAL NIGHT GREAT
GOLD GREEN RIGHT FOR FROM OF IF FIRE FOG FAR FAST FIND FLAG FRIEND YOU YES MY
DAY THEY SAY STAY YEAR EARLY KEY KNOW TAKE MAKE DARK PARK POINT PORT PAPER PEN
PLEASE SKIP WALK BOAT BLUE BELL BUT BY BRIDGE BIRD VERY OVER RIVER LOVE EVER
HAVE VOICE SEVEN JOY JOIN JUST JUMP NEXT SIX BOX EXTRA QUIET QUICK QUEEN ZERO
ZOO MAZE LAZY
`
  .trim()
  .split(/\s+/);

export const wordsFrom = (chars: string[], longest = 7): string[] => {
  const known = new Set(chars);
  return WORDS.filter(
    (word) =>
      word.length <= longest && word.split('').every((char) => known.has(char)),
  );
};

export const pick = <T>(items: T[]): T =>
  items[Math.floor(Math.random() * items.length)];

export const shuffle = <T>(items: T[]): T[] =>
  items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

/** Picks at random, leaning towards characters that are still shaky. */
export const pickWeak = (
  chars: string[],
  scoreOf: (char: string) => number,
  avoid?: string,
): string => {
  const options = chars.length > 1 ? chars.filter((c) => c !== avoid) : chars;
  const weights = options.map((char) => 1.15 - scoreOf(char));
  let roll = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
  return options.find((_, i) => (roll -= weights[i]) <= 0) ?? options[0];
};
