(() => {
  const EQUIPMENT = [
    ['rack','Squat rack'],['barbell','Barbell & plates'],['plates','Loose plates'],['bench','Bench'],
    ['pullup','Pull-up bar'],['dumbbells','Dumbbells'],['bands','Resistance bands'],['treadmill','Treadmill'],
    ['jumprope','Jump ropes'],['kettlebell','Kettlebells'],['box','Plyo box'],['rower','RowErg'],
    ['bike','Air bike'],['bikeerg','BikeErg'],['skierg','SkiErg'],['medball','Medicine ball'],
    ['walltarget','Wall-ball target'],['sandbag','Sandbag'],['sled','Sled'],['rings','Rings'],
    ['parallettes','Parallettes'],['ropeclimb','Climbing rope'],['ghd','GHD'],
    ['backextension','Back-extension bench'],['abmat','AbMat'],['battleropes','Battle ropes'],
    ['weightvest','Weight vest / ruck'],['slamball','Slam ball'],['dball','D-ball / heavy ball'],
    ['adjustablebench','Adjustable bench'],['dipstation','Dip station'],['landmine','Landmine attachment'],
    ['cable','Cable machine'],['trapbar','Trap bar'],['safetybar','Safety squat bar'],
    ['jerkblocks','Jerk / pulling blocks'],['yoke','Yoke / strongman'],
    ['runspace','Running / shuttle space'],['handstandwall','Handstand wall space'],['sledsurface','Sled-compatible surface']
  ];

  const FORMAT_OPTIONS = ['Auto','AMRAP','For Time','21-15-9','Ladder','Chipper','Buy-In / Cash-Out','EMOM','E2MOM','Intervals','Death By'];
  const LEGACY_FORMATS = ['AMRAP','For Time','EMOM','E2MOM','Chipper','Intervals'];
  const FORMAT_BASE = {
    '21-15-9':'For Time',
    'Ladder':'For Time',
    'Buy-In / Cash-Out':'For Time',
    'Intervals':'For Time',
    'Death By':'EMOM'
  };
  const FORMAT_WEIGHTS = [
    ['For Time',20],['21-15-9',12],['Ladder',13],['Chipper',10],['Buy-In / Cash-Out',10],
    ['Intervals',10],['AMRAP',10],['EMOM',6],['E2MOM',5],['Death By',4]
  ];

  const defaults = {
    day:'Monday', trainingDays:3, cycleWeek:1, strengthRecords:{}, duration:'50', effort:'Normal', environment:'Indoor', format:'Auto', skill:false,
    equipment:{rack:true,barbell:true,plates:true,bench:true,pullup:true,dumbbells:true,bands:true,treadmill:true,jumprope:true},
    levels:{}, recentMoves:[], recentFormats:[], recentTemplates:[], customEquipment:[], customMovements:[]
  };

  function loadState() {
    try { return JSON.parse(localStorage.getItem('zzgg') || '{}'); }
    catch (error) { return {}; }
  }

  let equipmentCatalog = [...EQUIPMENT];
  const saved = loadState();
  const state = Object.assign({}, defaults, saved);
  state.equipment = Object.assign({}, defaults.equipment, saved.equipment || {});
  state.levels = saved.levels || {};
  state.recentMoves = saved.recentMoves || [];
  state.recentFormats = saved.recentFormats || [];
  state.recentTemplates = saved.recentTemplates || [];
  state.customEquipment = saved.customEquipment || [];
  state.customMovements = saved.customMovements || [];
  state.strengthRecords = saved.strengthRecords || {};
  if(![3,4,5].includes(Number(state.trainingDays)))state.trainingDays=3;
  if(![1,2,3,4].includes(Number(state.cycleWeek)))state.cycleWeek=1;

  MOVEMENTS.push(...state.customMovements.filter(custom => !MOVEMENTS.some(movement => movement.name === custom.name)));
  equipmentCatalog = equipmentCatalog.concat(state.customEquipment.map(item => [item.id,item.name]));
  // difficulty is a fixed movement property; levels stores each athlete's readiness.
  MOVEMENTS.forEach(movement => {
    movement.difficulty ??= movement.defaultLevel;
    state.levels[movement.name] ??= movement.defaultLevel;
  });
  // Restore persisted custom equipment dependencies after a refresh.
  state.customEquipment.forEach(item => (item.mapped || []).forEach(name => {
    const movement = MOVEMENTS.find(m => m.name === name);
    if (movement && !movement.equipment.includes(item.id)) movement.equipment.push(item.id);
  }));

  const save = () => localStorage.setItem('zzgg', JSON.stringify(state));
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const randomItem = items => items[Math.floor(Math.random() * items.length)];
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));
  const escapeHtml = value => String(value).replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));

  function shuffled(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      [result[index], result[target]] = [result[target], result[index]];
    }
    return result;
  }

  function weightedChoice(weightedItems) {
    const total = weightedItems.reduce((sum, item) => sum + item[1], 0);
    let roll = Math.random() * total;
    for (const [value, weight] of weightedItems) {
      roll -= weight;
      if (roll < 0) return value;
    }
    return weightedItems[weightedItems.length - 1][0];
  }

  function available(movement) {
    const equipmentReady = movement.equipment.every(item => state.equipment[item]);
    const outdoorOnly = ['Outdoor run','Sprint','Shuttle run','Hill sprint'].includes(movement.name);
    return equipmentReady && (!outdoorOnly || state.environment === 'Outdoor');
  }

  function eligible(movement, format, level = 'Green') {
    if (state.levels[movement.name] !== level || !available(movement)) return false;
    if (!format) return true;
    const baseFormat = FORMAT_BASE[format] || format;
    return movement.formats.includes(baseFormat);
  }

  const dailyPlan = () => WOODCREST.plan(state.trainingDays, state.day);
  function strength() {
    const lift = dailyPlan().lifts[0];
    if (!lift) return null;
    const p = WOODCREST.prescription(lift, Number(state.cycleWeek), state.strengthRecords[lift], state.effort);
    return {name:p.name,scheme:`${p.sets} × ${p.reps}`,label:dailyPlan().objective.toUpperCase(),category:p.category};
  }

  function movementFamily(movement) {
    const name = movement.name.toLowerCase();
    const families = ['burpee','deadlift','squat','lunge','step-up','press','push-up','pull-up','row','carry','run','walk','jump-rope','jump','sit-up','plank','swing','clean','snatch'];
    return families.find(family => name.includes(family)) || movement.category.toLowerCase();
  }

  function matchesSlot(movement, slot) {
    const name = movement.name.toLowerCase();
    const bodyweight = movement.equipment.length === 0;
    const slotChecks = {
      any: () => true,
      engine: () => movement.category === 'Conditioning',
      lower: () => movement.category === 'Squat',
      hinge: () => movement.category === 'Hinge',
      press: () => movement.category === 'Press' && !name.includes('burpee'),
      pull: () => movement.category === 'Pull',
      core: () => movement.category === 'Core',
      carry: () => movement.category === 'Carry',
      burpee: () => name.includes('burpee'),
      power: () => movement.category === 'Olympic' || ['thruster','swing','snatch','clean','slam'].some(term => name.includes(term)),
      weighted: () => movement.equipment.length > 0 && movement.category !== 'Conditioning',
      bodyweight: () => bodyweight && movement.category !== 'Conditioning',
      'bodyweight-press': () => bodyweight && movement.category === 'Press' && !name.includes('burpee')
    };
    return (slotChecks[slot] || slotChecks.any)();
  }

  function adaptSlotsForStrength(slots) {
    const currentStrength = strength();
    if (!currentStrength) return [...slots];
    return slots.map(slot => {
      if (currentStrength.category === 'Squat' && slot === 'lower') return 'core';
      if (currentStrength.category === 'Press' && ['press','bodyweight-press'].includes(slot)) return 'core';
      if (currentStrength.category === 'Hinge' && slot === 'hinge') return 'pull';
      return slot;
    });
  }

  function movementPool(format, avoidStrengthCategory = true) {
    const all = MOVEMENTS.filter(movement => eligible(movement, format) && movement.formats.length);
    const currentStrength = strength();
    if (!avoidStrengthCategory || !currentStrength) return all;
    const complementary = all.filter(movement => movement.category !== currentStrength.category);
    return complementary.length >= 8 ? complementary : all;
  }

  function pickMovements(slots, format) {
    const adaptedSlots = adaptSlotsForStrength(slots);
    const pool = movementPool(format);
    const recent = new Set(state.recentMoves.slice(-14));
    const selected = [];

    for (const slot of adaptedSlots) {
      let candidates = pool.filter(movement => !selected.includes(movement) && matchesSlot(movement, slot));
      const fresh = candidates.filter(movement => !recent.has(movement.name));
      if (fresh.length) candidates = fresh;
      if (!candidates.length) {
        candidates = pool.filter(movement => !selected.includes(movement) && !recent.has(movement.name));
      }
      if (!candidates.length) candidates = pool.filter(movement => !selected.includes(movement));
      if (!candidates.length) break;

      const scored = candidates.map(movement => {
        const categoryBonus = selected.some(item => item.category === movement.category) ? 0 : 5;
        const familyBonus = selected.some(item => movementFamily(item) === movementFamily(movement)) ? 0 : 4;
        const slotBonus = matchesSlot(movement, slot) ? 6 : 0;
        const equipmentBonus = selected.some(item => item.equipment.join('|') === movement.equipment.join('|')) ? 0 : 1;
        return {movement, score:categoryBonus + familyBonus + slotBonus + equipmentBonus + Math.random()};
      }).sort((left, right) => right.score - left.score);
      selected.push(randomItem(scored.slice(0, Math.min(3, scored.length))).movement);
    }

    return selected;
  }

  function effortFactor() {
    return state.effort === 'Easy' ? 0.8 : state.effort === 'Hard' ? 1.2 : 1;
  }

  function roundedReps(value) {
    const adjusted = Math.max(1, value * effortFactor());
    if (adjusted >= 20) return Math.round(adjusted / 5) * 5;
    if (adjusted >= 10) return Math.round(adjusted / 2) * 2;
    return Math.round(adjusted);
  }

  function dose(movement, multiplier = 1) {
    const name = movement.name.toLowerCase();
    const factor = multiplier * effortFactor();
    if (name.includes('treadmill') || name.includes('run')) return `${Math.round((state.duration === '20' ? 150 : 200) * factor / 50) * 50} m`;
    if (name.includes('row for meters') || name.includes('bikeerg') || name.includes('skierg')) return `${Math.round(200 * factor / 50) * 50} m`;
    if (name.includes('calories')) return `${roundedReps(8 * multiplier)} cal`;
    if (name.includes('jump-rope')) return `${roundedReps(40 * multiplier)} reps`;
    if (movement.category === 'Carry') return `${roundedReps(30 * multiplier)} sec`;
    if (['hold','hang','plank','battle ropes','crawl','sled'].some(term => name.includes(term))) return `${roundedReps(25 * multiplier)} sec`;
    const base = {Squat:10,Hinge:10,Press:8,Pull:8,Olympic:6,Core:12,Conditioning:10}[movement.category] || 10;
    return `${roundedReps(base * multiplier)} reps`;
  }

  function movementLine(movement, multiplier = 1) {
    return `${dose(movement, multiplier)} ${movement.name.toLowerCase()}`;
  }

  function wodMinutes() {
    const hasStrength = dailyPlan().lifts.length>0;
    const values = hasStrength ? {'40':11,'50':15,'60':18} : {'40':18,'50':22,'60':28};
    return Math.max(6, values[state.duration] - (state.skill ? 1 : 0));
  }

  function chooseGeneratedFormat() {
    const allowed = WOODCREST.formats(dailyPlan(), state.recentFormats);
    let choices = FORMAT_WEIGHTS.filter(([format]) => allowed.includes(format) && !state.recentFormats.slice(-3).includes(format));
    if (!choices.length) choices = FORMAT_WEIGHTS.filter(([format]) => allowed.includes(format));
    return weightedChoice(choices);
  }

  const RECIPES = [
    {slots:['hinge','burpee'], focus:'Posterior-chain strength paired with simple full-body conditioning.'},
    {slots:['pull','engine'], focus:'Upper-body pulling balanced by cyclical conditioning.'},
    {slots:['weighted','engine'], focus:'Loaded work alternated with a repeatable engine effort.'},
    {slots:['lower','bodyweight-press'], focus:'Lower-body stamina balanced by bodyweight pressing.'},
    {slots:['press','pull'], focus:'A balanced upper-body push-pull challenge.'},
    {slots:['core','engine'], focus:'Trunk endurance while breathing hard.'},
    {slots:['power','core','engine'], focus:'Full-body power, trunk control, and conditioning in a compact triplet.'},
    {slots:['carry','bodyweight-press','engine'], focus:'Grip, bodyweight strength, and sustainable conditioning.'}
  ];

  const GENERATED_NAMES = ['QUICK DRAW','REDLINE','FULL SEND','THE WORKSHOP','OPEN ROAD','GEAR CHANGE','NO SHORTCUTS','STEADY HANDS'];

  function ensureMoveCount(moves, slots, format) {
    if (moves.length >= slots.length) return moves;
    const extras = pickMovements([...slots, ...Array(slots.length - moves.length).fill('any')], format);
    const combined = [...moves];
    extras.forEach(movement => { if (!combined.includes(movement) && combined.length < slots.length) combined.push(movement); });
    return combined;
  }

  function formatWorkout({name, format, moves, focus, target, strategy, source, direction}) {
    const minutes = wodMinutes();
    const safeMoves = moves.length ? moves : pickMovements(['bodyweight','core'], 'For Time');
    let title = name;
    let lines = [];

    if (format === 'AMRAP') {
      title = `${name} — ${minutes}-minute AMRAP`;
      lines = safeMoves.map(movement => movementLine(movement));
    } else if (format === 'For Time') {
      const rounds = state.effort === 'Easy' ? 3 : state.effort === 'Hard' ? 5 : 4;
      title = `${name} — ${rounds} rounds for time`;
      lines = safeMoves.map(movement => movementLine(movement));
    } else if (format === '21-15-9') {
      title = `${name} — 21-15-9 for time`;
      lines = safeMoves.slice(0,2).map(movement => movement.name.toLowerCase());
      lines.unshift('21, then 15, then 9 reps of each movement:');
    } else if (format === 'Ladder') {
      const descending = direction === 'descending' || (!direction && Math.random() < 0.5);
      title = `${name} — ${descending ? 'descending' : 'ascending'} ladder`;
      lines = [descending ? '10-9-8-7-6-5-4-3-2-1 reps:' : '2-4-6-8-10 reps:'];
      lines.push(...safeMoves.slice(0,2).map(movement => movement.name.toLowerCase()));
    } else if (format === 'Chipper') {
      title = `${name} — chipper for time`;
      lines = safeMoves.map((movement, index) => movementLine(movement, index === 0 || index === safeMoves.length - 1 ? 2 : 2.5));
      lines.unshift('Complete once, in order:');
    } else if (format === 'Buy-In / Cash-Out') {
      const [bookend, ...middle] = safeMoves;
      title = `${name} — buy-in / cash-out`;
      lines = [`Buy-in: ${movementLine(bookend, 2)}`,'Then 3 rounds:'];
      lines.push(...middle.map(movement => movementLine(movement)));
      lines.push(`Cash-out: ${movementLine(bookend, 2)}`);
    } else if (format === 'EMOM') {
      const stations = safeMoves.slice(0,3);
      const duration = Math.max(stations.length * 3, Math.floor(minutes / stations.length) * stations.length);
      title = `${name} — ${duration}-minute EMOM`;
      lines = stations.map((movement, index) => `Minute ${index + 1}: ${movementLine(movement)}`);
    } else if (format === 'E2MOM') {
      const rounds = clamp(Math.floor(minutes / 2), 4, 8);
      title = `${name} — every 2 minutes × ${rounds}`;
      lines = safeMoves.slice(0,2).map(movement => movementLine(movement));
      lines.push('Rest for the remainder of each 2-minute window.');
    } else if (format === 'Intervals') {
      const rounds = clamp(Math.floor(minutes / 3), 4, 7);
      title = `${name} — ${rounds} work/rest intervals`;
      lines = [`${state.effort === 'Hard' ? 2 : 90} ${state.effort === 'Hard' ? 'min' : 'sec'} work`, '60 sec recovery'];
      lines.push(`Alternate ${safeMoves.slice(0,2).map(movement => movement.name.toLowerCase()).join(' and ')} each work interval.`);
    } else if (format === 'Death By') {
      const movement = safeMoves[0];
      title = `${name} — death by ${movement.name.toLowerCase()}`;
      lines = [`Minute 1: ${state.effort === 'Easy' ? 2 : 3} reps`, `Add ${state.effort === 'Hard' ? 2 : 1} rep each minute`, 'Stop when the work no longer fits safely inside the minute.'];
    }

    return {
      title,
      format,
      lines,
      moves:safeMoves,
      focus,
      target,
      strategy,
      source
    };
  }

  function buildGeneratedWorkout(format) {
    const recipe = randomItem(RECIPES);
    let slots;
    if (format === 'Chipper') slots = ['engine','pull','lower','press','core'];
    else if (format === 'Buy-In / Cash-Out') slots = ['engine', ...recipe.slots.slice(0,2)];
    else if (format === 'EMOM') slots = recipe.slots.length >= 3 ? recipe.slots.slice(0,3) : [...recipe.slots,'core'];
    else if (format === 'E2MOM' || format === '21-15-9' || format === 'Ladder') slots = recipe.slots.slice(0,2);
    else if (format === 'Intervals') slots = ['engine', recipe.slots.find(slot => slot !== 'engine') || 'bodyweight'];
    else if (format === 'Death By') slots = ['bodyweight'];
    else slots = Math.random() < 0.65 ? recipe.slots.slice(0,2) : recipe.slots.slice(0,3);

    let moves = ensureMoveCount(pickMovements(slots, format), slots, format);
    for(let attempt=0;attempt<12 && !WOODCREST.quality(moves,dailyPlan());attempt++) moves=ensureMoveCount(pickMovements(slots,format),slots,format);
    if(!WOODCREST.quality(moves,dailyPlan())) {
      moves=MOVEMENTS.filter(m=>eligible(m,format)&&m.category==='Core').slice(0,1).concat(MOVEMENTS.filter(m=>eligible(m,format)&&m.category==='Conditioning').slice(0,1));
    }
    const targets = {
      'AMRAP':'A repeatable pace with minimal standing rest',
      'For Time':`${state.effort === 'Hard' ? '10–16' : '12–18'} minutes`,
      '21-15-9':'7–13 minutes',
      'Ladder':'8–15 minutes',
      'Chipper':'16–24 minutes',
      'Buy-In / Cash-Out':'12–20 minutes',
      'EMOM':'Finish each station with at least 15 seconds to recover',
      'E2MOM':'Finish each interval with 20–35 seconds to recover',
      'Intervals':'Keep the slowest round close to the fastest',
      'Death By':'8–14 completed minutes'
    };
    const strategies = {
      'AMRAP':'Choose a first-round pace you can still hold in the final two minutes.',
      'For Time':'Use planned breaks and keep transitions short.',
      '21-15-9':'Break the set of 21 before you have to; accelerate through 15 and 9.',
      'Ladder':'Stay smooth early and protect movement quality as the rep count changes.',
      'Chipper':'Keep moving. Break large sets into small, predictable chunks.',
      'Buy-In / Cash-Out':'Start controlled so the closing effort can match the opening one.',
      'EMOM':'Scale reps, not mechanics. Every minute should remain repeatable.',
      'E2MOM':'Finish calmly, breathe, and begin the next interval on time.',
      'Intervals':'Do not sprint round one. Match output from the first interval to the last.',
      'Death By':'Use the remaining seconds to breathe and stay relaxed in the early minutes.'
    };

    return formatWorkout({
      name:randomItem(GENERATED_NAMES), format, moves, focus:recipe.focus,
      target:targets[format], strategy:strategies[format], source:'Intelligently generated'
    });
  }

  function templateCompatible(template) {
    const slots = adaptSlotsForStrength(template.slots);
    const pool = movementPool(template.format);
    return slots.every(slot => pool.some(movement => matchesSlot(movement, slot))) || pool.length >= slots.length;
  }

  function buildCuratedWorkout() {
    const recentTemplates = new Set(state.recentTemplates.slice(-2));
    let templates = HYBRID_WOD_TEMPLATES.filter(template => !recentTemplates.has(template.id) && templateCompatible(template));
    if (!templates.length) templates = HYBRID_WOD_TEMPLATES.filter(templateCompatible);
    const template = randomItem(templates.length ? templates : HYBRID_WOD_TEMPLATES);
    let moves = ensureMoveCount(pickMovements(template.slots, template.format), template.slots, template.format);
    for(let attempt=0;attempt<12 && !WOODCREST.quality(moves,dailyPlan());attempt++) moves=ensureMoveCount(pickMovements(template.slots,template.format),template.slots,template.format);
    const workout = formatWorkout({
      name:template.name,
      format:template.format,
      moves,
      focus:template.focus,
      target:template.target,
      strategy:template.strategy,
      source:'Curated adaptable template',
      direction:template.direction
    });
    workout.templateId = template.id;
    return workout;
  }

  function makeWod(requestedFormat = state.format, options = {}) {
    const forceSource = options.source;
    const useCurated = requestedFormat === 'Auto' && forceSource === 'curated';
    if (useCurated) return buildCuratedWorkout();
    const format = requestedFormat === 'Auto' ? chooseGeneratedFormat() : requestedFormat;
    return buildGeneratedWorkout(format);
  }

  function chooseSkill(excludedMoves) {
    const excluded = new Set(excludedMoves.map(movement => movement.name));
    let pool = MOVEMENTS.filter(movement => eligible(movement, null, 'Yellow') && movement.skillEligible && !excluded.has(movement.name));
    const fresh = pool.filter(movement => !state.recentMoves.slice(-14).includes(movement.name));
    if (fresh.length) pool = fresh;
    return pool.length ? randomItem(pool) : null;
  }

  function warmupLines(moves) {
    const categories = new Set(moves.map(movement => movement.category));
    const lines = ['2 minutes easy movement to raise your heart rate'];
    if (categories.has('Squat') || categories.has('Hinge')) lines.push('Hip openers, air squats, and controlled hinges');
    if (categories.has('Press') || categories.has('Pull')) lines.push('Shoulder circles, scapular pulls, and easy push-ups');
    if (categories.has('Core')) lines.push('Dead bugs and short plank holds');
    lines.push(`Two light practice rounds of ${moves.slice(0,2).map(movement => movement.name.toLowerCase()).join(' + ')}`);
    return lines.slice(0,4);
  }

  const app = $('#app');
  app.innerHTML = `<div class="app"><aside class="side"><div class="brand">ZACK + ZAYNE<small>GARAGE GYM</small></div><nav class="nav">${[['generate','▷ Generate'],['movements','Movements'],['equipment','Equipment'],['named','Named WODs']].map((item,index) => `<button data-page="${item[0]}" class="${index ? '' : 'active'}">${item[1]}</button>`).join('')}</nav></aside><main class="main"><section id="generate" class="page active"></section><section id="movements" class="page"></section><section id="equipment" class="page"></section><section id="named" class="page"></section></main></div>`;

  const segmented = (key, options) => `<div class="seg" data-key="${key}">${options.map(([label,value]) => `<button data-value="${value}" class="${state[key] === value ? 'active' : ''}">${label}</button>`).join('')}</div>`;

  function renderGenerate() {
    const activeEquipment = Object.values(state.equipment).filter(Boolean).length;
      const equipmentReadyCount = MOVEMENTS.filter(available).length;
      const wodReadyCount = MOVEMENTS.filter(m => eligible(m, null)).length;
    $('#generate').innerHTML = `<header class="headline"><h1>Tonight's workout</h1><p>Intentional programming, adapted to your garage gym.</p></header><div class="grid"><div class="card"><h2>SESSION SETUP</h2><span class="label">Day</span>${segmented('day',WOODCREST.schedule(state.trainingDays).map(day => [day.slice(0,3),day]))}<span class="label">Training days per week</span>${segmented('trainingDays', [['3 days',3],['4 days',4],['5 days',5]])}<span class="label">Strength cycle week</span>${segmented('cycleWeek', [['1',1],['2',2],['3',3],['4',4]])}<span class="label">Duration</span>${segmented('duration',[['40 min','40'],['50 min','50'],['60 min','60']])}<span class="label">Effort</span>${segmented('effort',[['Easy','Easy'],['Normal','Normal'],['Hard','Hard']])}<label class="label">WOD format</label><select id="format">${FORMAT_OPTIONS.map(format => `<option ${state.format === format ? 'selected' : ''}>${format}</option>`).join('')}</select><p class="helper">Auto selects formats to fit the day's training objective.</p><span class="label">Environment</span>${segmented('environment',[['Indoor','Indoor'],['Outdoor','Outdoor']])}<div class="toggle"><div><b>Skill practice</b><div class="helper">Optional Yellow-movement technique block.</div></div><button id="skill" class="switch ${state.skill ? 'on' : ''}"></button></div><p class="helper">◇ ${activeEquipment} equipment types enabled · ${equipmentReadyCount} equipment-compatible movements · ${wodReadyCount} WOD-ready</p><button id="generateBtn" class="btn primary">GENERATE WORKOUT</button><p class="helper center">Weekly planning, equipment, and recent-use protection enabled</p><details><summary>Strength records (optional)</summary><div id="strengthRecords">${Object.entries(WOODCREST.LIFTS).map(([key,lift])=>`<label class="label">${lift.name} best lift</label><div class="record-row"><input type="number" min="0" max="2000" step="5" data-record="${key}" value="${state.strengthRecords[key]?.weight||''}" placeholder="Weight (lb)"><select data-reps="${key}">${[1,3,5].map(r=>`<option value="${r}" ${Number(state.strengthRecords[key]?.reps||1)===r?'selected':''}>${r}RM</option>`).join('')}</select></div>`).join('')}</div></details><details><summary>View week</summary><div id="weekView">${WOODCREST.schedule(state.trainingDays).map(day=>{const p=WOODCREST.plan(state.trainingDays,day);return `<p><b>${day}</b>: ${p.objective} · ${p.lifts.map(l=>WOODCREST.LIFTS[l].name).join(' + ')||'No primary lift'}</p>`}).join('')}</div></details></div><div class="card"><div class="workhead"><h2 id="title"></h2><span class="pill" id="pill"></span></div><div id="result"></div><button id="regen" class="btn secondary">↻ Regenerate WOD</button><p class="helper center">Keeps strength work unchanged. No completion or weight tracking.</p></div></div>`;

    $$('.seg').forEach(group => group.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      state[group.dataset.key] = ['trainingDays','cycleWeek'].includes(group.dataset.key) ? Number(event.target.dataset.value) : event.target.dataset.value;
      if(group.dataset.key==='trainingDays' && !WOODCREST.schedule(state.trainingDays).includes(state.day))state.day='Monday';
      save();
      renderGenerate();
    });
    $('#format').onchange = event => { state.format = event.target.value; save(); };
    $('#skill').onclick = () => { state.skill = !state.skill; save(); renderGenerate(); };
    $$('[data-record]').forEach(input=>input.onchange=()=>{const key=input.dataset.record, weight=Number(input.value),reps=Number($(`[data-reps="${key}"]`).value);if(weight>0&&weight<=2000)state.strengthRecords[key]={weight,reps};else delete state.strengthRecords[key];save();renderGenerate();});
    $$('[data-reps]').forEach(input=>input.onchange=()=>{const key=input.dataset.reps,weight=Number($(`[data-record="${key}"]`).value);if(weight>0&&weight<=2000)state.strengthRecords[key]={weight,reps:Number(input.value)};save();renderGenerate();});
    $('#generateBtn').onclick = build;
    $('#regen').onclick = build;
    build();
  }

  function build() {
    const plan = dailyPlan();
    const strengthBlock = strength();
    // Rotate valid alternatives within the planned objective, rather than returning the same fixed text.
    state.easyVariant = (Number(state.easyVariant) || 0) + 1;
    const aerobicChoices = [
      ['STEADY ENGINE — comfortable aerobic work', [state.equipment.treadmill ? '25–35 minutes treadmill walk or run at conversational pace' : '25–35 minutes comfortable continuous movement', '8 minutes hip, ankle and shoulder mobility']],
      ['AEROBIC INTERVALS — controlled pace', [state.equipment.treadmill ? '6 rounds: 4 minutes brisk treadmill walk or easy run, 1 minute relaxed walk' : '6 rounds: 4 minutes comfortable movement, 1 minute easy recovery', '8 minutes mobility and easy stretching']],
      ['EASY ENGINE + SKILL', [state.equipment.treadmill ? '15–20 minutes comfortable treadmill walking' : '15–20 minutes comfortable continuous movement', '8 minutes relaxed jump-rope technique (or marching if rope unavailable)', '8 minutes hips, ankles and shoulders mobility']]
    ];
    const easyChoices = [
      ['OPTIONAL EASY FINISHER', ['8–10 minutes comfortable walking or mobility']],
      ['OPTIONAL CORE + RECOVERY', ['2 easy rounds: 30 seconds side plank each side, 8 dead bugs per side', '5 minutes comfortable walking']],
      ['OPTIONAL TECHNIQUE FINISHER', ['6–8 minutes gentle jump-rope practice or marching', '5 minutes shoulder and hip mobility']]
    ];
    const fixedChoices = plan.objective === 'Aerobic + Mobility' ? aerobicChoices : easyChoices;
    const fixedChoice = fixedChoices[(state.easyVariant - 1) % fixedChoices.length];
    const workout = ['Strength-Focused','Aerobic + Mobility'].includes(plan.objective)
      ? {title:fixedChoice[0],format:plan.objective==='Aerobic + Mobility'?'Aerobic':'Easy',lines:fixedChoice[1],moves:[],focus:plan.objective==='Aerobic + Mobility'?'Aerobic development and recovery':'Low-fatigue movement after strength',target:'Conversational / easy effort',strategy:'Stay comfortable; preserve the planned training stimulus.',source:'Weekly plan'}
      : makeWod();
    const skillMove = state.skill ? chooseSkill(workout.moves) : null;
    let blockNumber = 1;
    const blocks = [];

    blocks.push(`<div class="block"><div class="blockhead"><span>${String(blockNumber++).padStart(2,'0')} &nbsp; WARM-UP</span><span>${state.duration === '20' ? 3 : 5} min</span></div><div class="blockbody"><ul>${warmupLines(workout.moves).map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul></div></div>`);

    if (plan.lifts.length) {
      const prescriptions=plan.lifts.map(lift=>WOODCREST.prescription(lift,Number(state.cycleWeek),state.strengthRecords[lift],state.effort));
      const html=prescriptions.map(p=>`<div class="strength-entry"><h3>${escapeHtml(p.name)}</h3><b>${p.sets} × ${p.reps}${p.load ? ` @ ${p.load} lb` : ''}</b><p class="muted">${Math.round(p.percent*100)}% training max · ${p.rir} reps in reserve</p></div>`).join('');
      const accessories=WOODCREST.ACCESSORIES[plan.lifts[0]];
      blocks.push(`<div class="block"><div class="blockhead"><span>${String(blockNumber++).padStart(2,'0')} &nbsp; STRENGTH</span><span>20–28 min</span></div><div class="blockbody">${html}<p><b>Supporting work:</b> ${accessories.map(escapeHtml).join(' + ')} · 2 sets of 8–12</p></div></div>`);
    }
    if (false && strengthBlock) {
      blocks.push(`<div class="block"><div class="blockhead"><span>${String(blockNumber++).padStart(2,'0')} &nbsp; STRENGTH</span><span>${state.duration === '20' ? 12 : 20} min</span></div><div class="blockbody"><h3>${strengthBlock.name}</h3><b>${strengthBlock.scheme}</b><p class="muted">Choose individual loads. Alternate sets.</p></div></div>`);
    }

    if (skillMove) {
      blocks.push(`<div class="block"><div class="blockhead"><span>${String(blockNumber++).padStart(2,'0')} &nbsp; SKILL PRACTICE</span><span>8 min</span></div><div class="blockbody"><h3>${escapeHtml(skillMove.name)}</h3><p class="muted">Technique work only. Stop before fatigue changes mechanics.</p></div></div>`);
    }

    blocks.push(`<div class="block featured"><div class="blockhead"><span>${String(blockNumber).padStart(2,'0')} &nbsp; CONDITIONING</span><span>${escapeHtml(workout.format)}</span></div><div class="blockbody"><div class="source-tag">${escapeHtml(workout.source)}</div><h3>${escapeHtml(workout.title)}</h3><ul>${workout.lines.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul><div class="meta-grid"><div><b>FOCUS</b><p>${escapeHtml(workout.focus)}</p></div><div><b>TARGET</b><p>${escapeHtml(workout.target)}</p></div></div><p class="strategy"><b>STRATEGY:</b> ${escapeHtml(workout.strategy)}</p><p class="muted">Same workout for both. Scale load or reps to preserve the intended stimulus.</p></div></div>`);

    $('#title').textContent = `${state.day.toUpperCase()} / ${state.duration} MIN`;
    $('#pill').textContent = plan.objective.toUpperCase();
    $('#result').innerHTML = blocks.join('');

    state.recentMoves.push(...workout.moves.map(movement => movement.name));
    state.recentMoves = state.recentMoves.slice(-30);
    state.recentFormats.push(workout.format);
    state.recentFormats = state.recentFormats.slice(-10);
    if (workout.templateId) {
      state.recentTemplates.push(workout.templateId);
      state.recentTemplates = state.recentTemplates.slice(-6);
    }
    save();
  }

  function renderMoves() {
    const categories = ['All',...new Set(MOVEMENTS.map(movement => movement.category))];
    $('#movements').innerHTML = `<header class="headline"><h1>Movement library</h1><p>Movement difficulty is fixed; readiness is your personal setting for all ${MOVEMENTS.length} movements.</p></header><div class="card"><div class="toolbar"><input id="search" placeholder="Search movements"><select id="cat">${categories.map(category => `<option>${category}</option>`).join('')}</select></div><p class="helper">Readiness: Green = ready for WODs; Yellow = technique practice; Red = not currently available. Change these individually as your ability improves.</p><div id="moveCount" class="count"></div><div id="moves" class="list"></div></div>`;
    const draw = () => {
      const term = $('#search').value.toLowerCase();
      const category = $('#cat').value;
      const movements = MOVEMENTS.filter(movement => (category === 'All' || movement.category === category) && movement.name.toLowerCase().includes(term));
      $('#moveCount').textContent = `Showing ${movements.length} of ${MOVEMENTS.length} movements`;
      $('#moves').innerHTML = movements.map(movement => `<div class="row"><div><span class="status ${state.levels[movement.name]}"></span><b>${escapeHtml(movement.name)}</b><div class="helper">${escapeHtml(movement.category)} · Difficulty: ${escapeHtml(movement.difficulty)} · ${movement.equipment.length ? movement.equipment.map(escapeHtml).join(', ') : 'No equipment'}</div></div><select data-m="${escapeHtml(movement.name)}">${['Green','Yellow','Red'].map(level => `<option ${state.levels[movement.name] === level ? 'selected' : ''}>${level}</option>`).join('')}</select></div>`).join('');
      $$('[data-m]').forEach(select => select.onchange = () => { state.levels[select.dataset.m] = select.value; save(); draw(); });
    };
    $('#search').oninput = draw;
    $('#cat').onchange = draw;
    draw();
  }

  function renderEquipment() {
    const mapOptions = MOVEMENTS.map(movement => `<label class="checkline"><input type="checkbox" data-map="${escapeHtml(movement.name)}"><span>${escapeHtml(movement.name)} <small class="helper">${escapeHtml(movement.category)}</small></span></label>`).join('');
    $('#equipment').innerHTML = `<header class="headline"><h1>Equipment manager</h1><p>Choose what this gym has. More enabled equipment expands the movement pool, subject to athlete readiness.</p></header><div class="card"><h2>Equipment inventory</h2><p class="helper">${MOVEMENTS.filter(available).length} movements match selected equipment; ${MOVEMENTS.filter(m => eligible(m, null)).length} are currently WOD-ready.</p><div class="equipment">${equipmentCatalog.map(([id,name]) => `<label class="eq"><input type="checkbox" data-e="${id}" ${state.equipment[id] ? 'checked' : ''}><span><b>${escapeHtml(name)}</b><div class="helper">${state.equipment[id] ? 'Enabled' : 'Disabled'}</div></span></label>`).join('')}</div><h2 class="section-title">Add custom equipment</h2><div class="form-grid"><label><span class="label">Equipment name</span><input id="ceName" placeholder="Leg press machine"></label><label><span class="label">Equipment type</span><select id="ceType"><option>Lower-body machine</option><option>Upper-body machine</option><option>Conditioning machine</option><option>Free weight</option><option>General accessory</option></select></label></div><span class="label">Map existing movements (optional)</span><input id="mapSearch" placeholder="Search movement library"><div id="mapList" class="checklist">${mapOptions}</div><span class="label">Create a new movement (optional)</span><div class="form-grid"><input id="cmName" placeholder="Leg press"><select id="cmCat">${['Squat','Hinge','Press','Pull','Olympic','Core','Carry','Conditioning'].map(category => `<option>${category}</option>`).join('')}</select><select id="cmLevel"><option>Green</option><option>Yellow</option><option>Red</option></select><label class="eq"><input id="cmWod" type="checkbox"><span>Allow in generated WODs</span></label></div><button id="addCE" class="btn primary">ADD EQUIPMENT</button><div id="ceMsg" class="helper"></div>${state.customEquipment.length ? `<h2 class="section-title">Custom equipment</h2><div class="custom-grid">${state.customEquipment.map(item => `<article class="custom-card"><h3>${escapeHtml(item.name)}</h3><div class="helper">${escapeHtml(item.type)}</div><p>${(item.mapped || []).length} mapped movement(s)${item.customMove ? ` · ${escapeHtml(item.customMove)}` : ''}</p><button class="btn danger smallbtn" data-del="${item.id}">Delete</button></article>`).join('')}</div>` : ''}</div>`;

    $$('[data-e]').forEach(input => input.onchange = () => { state.equipment[input.dataset.e] = input.checked; save(); renderEquipment(); });
    $('#mapSearch').oninput = event => {
      const term = event.target.value.toLowerCase();
      $$('#mapList .checkline').forEach(label => { label.style.display = label.textContent.toLowerCase().includes(term) ? 'flex' : 'none'; });
    };
    $('#addCE').onclick = () => {
      const name = $('#ceName').value.trim();
      const customMove = $('#cmName').value.trim();
      if (name.length < 2) { $('#ceMsg').textContent = 'Enter an equipment name.'; return; }
      if (equipmentCatalog.some(item => item[1].toLowerCase() === name.toLowerCase())) { $('#ceMsg').textContent = 'That equipment already exists.'; return; }
      if (customMove && MOVEMENTS.some(movement => movement.name.toLowerCase() === customMove.toLowerCase())) { $('#ceMsg').textContent = 'That movement already exists. Select it from the mapping list instead.'; return; }

      const id = `custom_${Date.now()}`;
      const mapped = $$('[data-map]:checked').map(input => input.dataset.map);
      state.customEquipment.push({id,name,type:$('#ceType').value,mapped,customMove:customMove || null});
      state.equipment[id] = true;
      equipmentCatalog.push([id,name]);
      mapped.forEach(movementName => {
        const movement = MOVEMENTS.find(item => item.name === movementName);
        if (movement && !movement.equipment.includes(id)) movement.equipment.push(id);
      });
      if (customMove) {
        const level = $('#cmLevel').value;
        const allowInWod = $('#cmWod').checked;
        const movement = {name:customMove,category:$('#cmCat').value,equipment:[id],defaultLevel:level,difficulty:level,formats:allowInWod ? [...LEGACY_FORMATS] : [],skillEligible:level === 'Yellow'};
        state.customMovements.push(movement);
        MOVEMENTS.push(movement);
        state.levels[customMove] = level;
      }
      save();
      renderEquipment();
    };
    $$('[data-del]').forEach(button => button.onclick = () => {
      const id = button.dataset.del;
      const record = state.customEquipment.find(item => item.id === id);
      state.customEquipment = state.customEquipment.filter(item => item.id !== id);
      delete state.equipment[id];
      equipmentCatalog = equipmentCatalog.filter(item => item[0] !== id);
      MOVEMENTS.forEach(movement => { movement.equipment = movement.equipment.filter(item => item !== id); });
      if (record && record.customMove) {
        state.customMovements = state.customMovements.filter(movement => movement.name !== record.customMove);
        const index = MOVEMENTS.findIndex(movement => movement.name === record.customMove);
        if (index >= 0) MOVEMENTS.splice(index,1);
        delete state.levels[record.customMove];
      }
      save();
      renderEquipment();
    });
  }

  function renderNamed() {
    $('#named').innerHTML = `<header class="headline"><h1>Named WODs</h1><p>Benchmarks and Hero workouts stay separate from nightly generation.</p></header><div class="notice">Option B changes only nightly generation. This catalog contains ${NAMED_WORKOUTS.length} common named workouts.</div><div class="named">${NAMED_WORKOUTS.map(workout => {
      const missing = workout.equipment.filter(item => !state.equipment[item]);
      return `<article class="card"><h2>${escapeHtml(workout.name)} <span class="pill">${escapeHtml(workout.type)}</span></h2><b>${escapeHtml(workout.format)} · ${escapeHtml(workout.duration)}</b><p>${escapeHtml(workout.prescription)}</p><p class="helper">${missing.length ? `Missing: ${missing.map(escapeHtml).join(', ')}` : 'Compatible with enabled equipment'}</p></article>`;
    }).join('')}</div>`;
  }

  $$('.nav button').forEach(button => button.onclick = () => {
    $$('.nav button').forEach(item => item.classList.remove('active'));
    $$('.page').forEach(page => page.classList.remove('active'));
    button.classList.add('active');
    $(`#${button.dataset.page}`).classList.add('active');
    ({generate:renderGenerate,movements:renderMoves,equipment:renderEquipment,named:renderNamed}[button.dataset.page])();
  });

  renderGenerate();
  window.ZZ = {dailyPlan,eligible, makeWod, buildGeneratedWorkout, buildCuratedWorkout, pickMovements, chooseSkill, strength, state, FORMAT_OPTIONS};
})();
