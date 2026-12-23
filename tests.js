/* Answer matching tests. Run "node tests.js" or open tests.html. */
(function () {
  const node = typeof module !== "undefined" && module.exports;
  const M = node ? require("./matcher.js") : RorillionMatcher;
  const DB = node ? require("./questions.js") : { QUESTIONS, ARTIST_ALIASES };
  const CLARIFY = "(asks to be more specific)", WRONG = "(incorrect)";
  // question id: [what the player types, what it should become]
  const CASES = {
    songs: [
      ["you dont know me like that", "U DON’T KNOW ME LIKE THAT"], ["drag pth", "Drag Path"], ["DRAG PATH - twenty one pilots", "Drag Path"],
      ["the place where he inserted the blade", "The Place Where He Inserted the Blade"], ["place where he inserted blade", "The Place Where He Inserted the Blade"],
      ["Tonight Tonight (Remastered 2012)", "Tonight, Tonight"], ["snow globes live at bush hall", "Snow Globes"], ["Snow Globes by BCNR", "Snow Globes"],
      ["luv sic pt 3", "Luv (sic.) pt3"], ["luv sic part 3", "Luv (sic.) pt3"], ["luv sic", CLARIFY], ["luv sic pt 2", WRONG],
      ["dancing with somebody", "dancinwithsomebawdy"], ["inner bloom", "Innerbloom"], ["mad at me", "Mad at Me"], ["mad at you", WRONG],
      ["Quadeca", WRONG], ["black country new road", WRONG], ["BCNR", WRONG], ["coldplay", WRONG], ["intro by the xx", WRONG],
      ["heavenly fathr", "Heavenly Father"], ["song", WRONG], ["basketball", WRONG], ["marine", WRONG], ["baby", WRONG], ["", WRONG]
    ],
    classes: [
      ["Calc 3", "Calculus III"], ["Calculus 3", "Calculus III"], ["calculus iii", "Calculus III"], ["calc 1", "Calculus I"], ["calculus one", "Calculus I"], ["Calculus II", "Calculus II"],
      ["calculus", CLARIFY], ["calclus", CLARIFY], ["Calculus 4", WRONG], ["German 1", "Elementary German I"], ["German", "Elementary German I"], ["German 2", WRONG],
      ["Stats", "Probability and Statistics"], ["Public Speaking", "Rhetoric and Public Address"], ["Criminal Justice", "Foundation of Criminal Justice"], ["criminal justise", "Foundation of Criminal Justice"], ["Justice", "Justice"],
      ["honors thesis 1", "Honors Thesis I"], ["honors thesis II", "Honors Thesis II"], ["honors thesis", CLARIFY], ["Music Appreciation", "Appreciation of Music"], ["agriculture", "Introduction to Agricultural Sciences"],
      ["pyschology", "Introduction to General Psychology"], ["sociology", WRONG], ["first year seminar", "First-Year Seminar"], ["first year seminar in writing", "First-Year Seminar in Writing"],
      ["programming problem solving 2", "Programming Problem Solving II"], ["programming problem solving 2 lab", "Programming Problem Solving II Lab"], ["programming", CLARIFY],
      ["data analytics", CLARIFY], ["intro to data analytics", "Introduction to Data Analytics"], ["machine lerning class", "Machine Learning"], ["speed & agility", "Speed and Agility"],
      ["orchestra", "Orchestra"], ["orchestera", "Orchestra"], ["spanish", WRONG], ["american history", WRONG], ["basketball", WRONG]
    ],
    concerts: [
      ["TOP", "Twenty One Pilots"], ["TØP", "Twenty One Pilots"], ["21 Pilots", "Twenty One Pilots"], ["twenty one piolts", "Twenty One Pilots"], ["Quadecca", "Quadeca"], ["J.I.D.", "JID"], ["JID", "JID"],
      ["kid", WRONG], ["Alexander23", "Alexander 23"], ["alexander 24", WRONG], ["alexander", WRONG], ["the weekend", "The Weeknd"], ["melany martinez", "Melanie Martinez"], ["the national", "The National"], ["japanese house", "The Japanese House"], ["the house", WRONG]
    ],
    artists: [
      ["Kanye", "Kanye West"], ["Ye", "Kanye West"], ["BCNR", "Black Country, New Road"], ["black country new road", "Black Country, New Road"], ["black county new road", "Black Country, New Road"], ["Hiroyuki Sawano", "Sawano Hiroyuki"], ["hiroyuki sawno", "Sawano Hiroyuki"],
      ["j cole", "J. Cole"], ["noah khan", "Noah Kahan"], ["kendrik lamar", "Kendrick Lamar"], ["bon ivor", "Bon Iver"], ["brakance", "brakence"], ["drake", WRONG], ["kenny", WRONG], ["danny", WRONG], ["miller", WRONG]
    ],
    youtube: [
      ["MrBeast", "MrBeast"], ["mr beast", "MrBeast"], ["mr. beast gaming", "MrBeast Gaming"], ["MrBeast 2", "MrBeast 2"], ["mrbeast 3", WRONG], ["beast reacts", "Beast Reacts"], ["beast", CLARIFY],
      ["Weesel Origami", "위슬 종이접기 [Weesel Origami]"], ["위슬 종이접기", "위슬 종이접기 [Weesel Origami]"], ["wesel origami", "위슬 종이접기 [Weesel Origami]"],
      ["vsauce", "Vsauce"], ["vsauce2", "Vsauce2"], ["vsauce 3", WRONG], ["game theory", "The Game Theorists"], ["the food theorists", WRONG], ["film theorists", "The Film Theorists"],
      ["penguinz0", "penguinz0"], ["moist critikal", "penguinz0"], ["jo nakashima", "Origami with Jo Nakashima"], ["jo nakashima 2", "Jo Nakashima II"], ["origami", WRONG], ["luke davidson", CLARIFY], ["luke davidson facts", "Luke Davidson Facts"],
      ["anthony fantano", "fantano"], ["ryan trahan", "Ryan Trahan"], ["ryan trahn", "Ryan Trahan"], ["gametoons", "GameToons"], ["gametunes", "GameTunes"], ["orange juice live", "Orange Juice - Live"], ["alex oconnor", "Alex O’Connor"], ["mark robber", "Mark Rober"],
      ["pewdiepie", WRONG], ["brawl", WRONG], ["shorts", WRONG], ["jidion", "JiDion"], ["jidionpremium", "JiDionPremium"]
    ],
    apps: [
      ["PvZ", "Plants vs. Zombies"], ["PvZ2", "Plants vs. Zombies 2"], ["plants versus zombies two", "Plants vs. Zombies 2"], ["plants vs zombies 3", WRONG], ["Chat GPT", "ChatGPT"], ["HBO", "HBO Max"],
      ["Calculator", "Calculator"], ["Calculator +", "Calculator +"], ["calculator+", "Calculator +"], ["calculator plus", "Calculator +"], ["Uber", "Uber"], ["Uber Driver", "Uber Driver"], ["Uber Eats", "Uber Eats"], ["ubereats", "Uber Eats"],
      ["Google", CLARIFY], ["google app", CLARIFY], ["google maps", "Google Maps"], ["google meet", WRONG], ["google slides", WRONG], ["google authenticator", WRONG], ["googel docs", "Google Docs"], ["app store", WRONG], ["maps", WRONG],
      ["AXS", "AXS"], ["axe", WRONG], ["delta", "Fly Delta"], ["sideswipe", "Rocket League Sideswipe"], ["teams", "Microsoft Teams"], ["canva", "Canva"], ["canvas", "Canvas"], ["canvs", CLARIFY], ["moving cows", "Mooving Cows"],
      ["chick fil a", "Chick-fil-A"], ["disney plus", "Disney+"], ["disney +", "Disney+"], ["tiktok app", "TikTok"], ["instgram", "Instagram"], ["willow", WRONG], ["snapchat", WRONG], ["cash app", WRONG], ["youtube music", WRONG], ["amazon music", WRONG], ["duo", CLARIFY], ["stats fm", "stats.fm"]
    ],
    netflix: [
      ["Vinland Sga", "Vinland Saga"], ["11/22/63", "11.22.63"], ["112263", "11.22.63"], ["11.22.64", WRONG], ["Bo Burnham Inside", "Bo Burnham: Inside"], ["Inside", "Bo Burnham: Inside"], ["inside out", WRONG],
      ["You", "You"], ["your", WRONG], ["yo", WRONG], ["you season 5", "You"], ["dark", "Dark"], ["darkk", WRONG], ["bark", WRONG], ["the dark knight", WRONG], ["love is blind season 8", "Love Is Blind"],
      ["bad guys 2", "The Bad Guys 2"], ["the bad guys", CLARIFY], ["the good guys 2", WRONG], ["deathnote", "Death Note"], ["stranger things", "Stranger Things"], ["strnager thigns", "Stranger Things"],
      ["seemingly perfect family", "The Seemingly Perfect Family"], ["family", WRONG], ["the family", WRONG], ["modern family", WRONG], ["bridgertin", "Bridgerton"], ["money hiest", "Money Heist"], ["zombie land", "Zombieland"]
    ]
  };

  function run() {
    const out = { problems: M.validate(DB.QUESTIONS, DB.ARTIST_ALIASES), failures: [], passed: 0, counts: [] };
    DB.QUESTIONS.forEach(q => {
      out.counts.push(`${q.label}: ${q.answers.length} answers`);
      const check = (typed, want) => {
        const r = M.match(q, typed, DB.ARTIST_ALIASES);
        const got = r.status === "correct" ? r.answer.answer : r.status === "clarify" ? CLARIFY : WRONG;
        if (got === want) out.passed++; else out.failures.push(`${q.label}: "${typed}" gave ${got}, wanted ${want}`);
      };
      (CASES[q.id] || []).forEach(c => check(c[0], c[1]));
      // Every answer and every alias must lead back to its own answer.
      q.answers.forEach(x => [x.answer, x.answer.toUpperCase(), ...x.aliases].forEach(t => check(t, x.answer)));
      // One swapped pair of letters in any longer answer must still work (or ask, never misfire).
      q.answers.forEach(x => {
        const s = x.answer; if (!/^[a-z .'’-]{8,}$/i.test(s)) return;
        for (let i = 2; i < s.length - 2; i++) {
          if (!/[a-z]{2}/i.test(s.slice(i, i + 2)) || s[i] === s[i + 1]) continue;
          const typo = s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2);
          const r = M.match(q, typo, DB.ARTIST_ALIASES);
          if (r.status === "correct" && r.answer !== x || r.status === "incorrect") out.failures.push(`${q.label}: typo "${typo}" gave ${r.status} ${r.answer ? r.answer.answer : ""}`);
          else out.passed++;
          break;
        }
      });
    });
    return out;
  }
  if (node) {
    const r = run();
    console.log(r.counts.join("\n"));
    console.log(`${r.passed} checks passed, ${r.failures.length} failed, ${r.problems.length} database problems`);
    [...r.problems, ...r.failures].forEach(x => console.log(" - " + x));
    if (r.failures.length || r.problems.length) process.exitCode = 1;
  } else window.runRorillionTests = run;
})();
