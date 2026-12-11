// StrengthLog exercise page slugs also identify the corresponding local video files.
const exerciseDemos = {
  "Bench press": "bench-press",
  "Barbell row": "barbell-row",
  "Overhead press": "overhead-press",
  "Pull-up": "pull-up",
  "Assisted pull-up": "assisted-pull-up",
  "Dips": "bar-dip",
  "Barbell biceps curl": "barbell-curl",
  "Close-grip bench press": "close-grip-bench-press",
  "Squat": "squat",
  "Romanian deadlift": "romanian-deadlift",
  "Leg press": "leg-press",
  "Walking lunges": "dumbbell-walking-lunge",
  "Calf raise": "standing-calf-raise",
  "Incline dumbbell press": "dumbbell-incline-press",
  "Seated cable row": "cable-close-grip-seated-row",
  "Lateral raises": "dumbbell-lateral-raise",
  "Face pull": "face-pull",
  "Hammer curl": "hammer-curl",
  "Triceps pushdown": "tricep-pushdown-with-rope",
  "Overhead triceps extension": "dumbbell-standing-triceps-extension",
  "Deadlift": "deadlift",
  "Bulgarian split squat": "bulgarian-split-squat",
  "Hamstring curl": "lying-leg-curl",
  "Hanging leg raise": "hanging-leg-raise",
  "Plank": "plank"
};
const exerciseDemoCredits = {
  "bulgarian-split-squat": {url: "https://www.youtube.com/watch?v=hbw7hdyOpq0", label: "NASM · Watch on YouTube", youtube: "hbw7hdyOpq0"},
  "dumbbell-standing-triceps-extension": {url: "https://www.youtube.com/watch?v=7h3lG2WnLXg", label: "OPEX Fitness · Watch on YouTube", youtube: "7h3lG2WnLXg"},
  plank: {url: "https://www.dvidshub.net/video/640237/plank", label: "U.S. Marine Corps · DVIDS source"}
};

// Frame bounds in pixels on the original 1024 × 1536 gym guide.
const exerciseGroups = [
  {
    title: "Upper body · Strength & arms",
    exercises: [
      {name: "Bench press", y: [162, 267], x: [[13, 100], [104, 186], [190, 260]]},
      {name: "Barbell row", y: [163, 267], x: [[278, 351], [358, 430], [437, 508]]},
      {name: "Overhead press", y: [163, 267], x: [[527, 600], [605, 675], [680, 751]]},
      {name: "Pull-up", y: [163, 267], x: [[769, 845], [851, 925], [932, 1010]]},
      {name: "Dips", y: [381, 482], x: [[15, 96], [102, 177], [182, 259]]},
      {name: "Barbell biceps curl", y: [381, 482], x: [[273, 348], [354, 430], [436, 510]]},
      {name: "Close-grip bench press", y: [382, 482], x: [[525, 609], [614, 698], [703, 787]]}
    ]
  },
  {
    title: "Lower body · Strength",
    exercises: [
      {name: "Squat", y: [629, 731], x: [[13, 84], [88, 150], [154, 213]]},
      {name: "Romanian deadlift", y: [629, 731], x: [[229, 292], [297, 363], [368, 422]]},
      {name: "Leg press", y: [629, 731], x: [[435, 500], [506, 567], [573, 632]]},
      {name: "Walking lunges", y: [629, 731], x: [[645, 703], [709, 769], [775, 832]]},
      {name: "Calf raise", y: [629, 731], x: [[846, 899], [904, 958], [964, 1012]]}
    ]
  },
  {
    title: "Upper body · Hypertrophy & arms",
    exercises: [
      {name: "Incline dumbbell press", y: [882, 965], x: [[283, 347], [353, 411], [417, 475]]},
      {name: "Seated cable row", y: [886, 966], x: [[488, 545], [551, 609], [615, 669]]},
      {name: "Lateral raises", y: [885, 966], x: [[683, 729], [734, 786], [791, 844]]},
      {name: "Face pull", y: [885, 966], x: [[858, 911], [917, 967], [973, 1014]]},
      {name: "Hammer curl", y: [1071, 1138], x: [[290, 354], [360, 424], [431, 489]]},
      {name: "Triceps pushdown", y: [1071, 1138], x: [[511, 581], [589, 652], [659, 728]]},
      {name: "Overhead triceps extension", y: [1071, 1138], x: [[750, 829], [838, 922], [931, 1011]]}
    ]
  },
  {
    title: "Lower body & core",
    exercises: [
      {name: "Deadlift", y: [1267, 1331], x: [[10, 74], [79, 142], [148, 209]]},
      {name: "Bulgarian split squat", y: [1267, 1331], x: [[223, 283], [290, 347], [354, 409]]},
      {name: "Hamstring curl", y: [1267, 1331], x: [[425, 485], [492, 548], [554, 608]]},
      {name: "Hanging leg raise", y: [1267, 1331], x: [[624, 674], [680, 733], [740, 800]]},
      {name: "Plank", y: [1267, 1331], x: [[815, 880], [887, 948], [955, 1014]]}
    ]
  }
];
