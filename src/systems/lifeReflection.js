/* W108 emotional life trajectories — prototype slice.
   A read-only mirror of the recorded life. Every line derives from records
   the game already keeps (per-person deed memories, contact/drift stamps,
   household, goals). Nothing here invents feelings: a thread appears only
   when its evidence exists, and each line says what it counted.
   Design calls (all GAME DESIGN, disclosed here):
   - No global "life score". The fix queue bans equating single/childless
     status with failure, so the mirror reports threads, never a judgement.
   - Solitude is split into "chosen solitude" (few household bonds but a
     recorded full inner/work life or close friends) vs "isolation" (few
     bonds plus drift/neglect records). Neither is framed as failure.
   - Thresholds: close bond = affection ≥ 70; lapsed = no contact for 24+
     months or an active drift; a thread needs ≥ 2 evidence items (1 for
     bereavement). GAME DESIGN. */
export function computeLifeReflection(S){
  const people=Object.values(S.people||{}).filter(p=>p&&p.id!=='player');
  const friendIds=new Set(S.relations?.friendIds||[]);
  const lapsedIds=[];
  let showedUp=0,letDown=0,closeBonds=0,lapsed=0,lost=0;
  const now=S.year*12+(S.month||1);
  for(const p of people){
    for(const m of (p.rel?.memories||[])){
      if(['helped_money','gift','supported_crisis','visited','kept_promise','proud_moment'].includes(m.kind))showedUp++;
      if(['refused_help','broke_promise','neglected','insulted'].includes(m.kind))letDown++;
    }
    if(p.alive){
      if((p.rel?.affection||0)>=70)closeBonds++;
      /* Lapsed mirrors the game's own drift rule (socialEnergy): friends
         only — family has its own ties — and never on a guessed last
         contact. A friend counts when their drift is already under way
         or a real contact record is 24+ months old. */
      if(friendIds.has(p.id)){
        const drifted=p.rel?.driftState==='drifting'||p.rel?.driftState==='noticed';
        const known=p.rel?.lastContactYear&&!p.rel?.lastContactUnknown;
        const months=known?now-(p.rel.lastContactYear*12+(p.rel.lastContactMonth||1)):null;
        if(drifted||(months!==null&&months>=24)){lapsed++;lapsedIds.push(p.id);}
      }
    }else if((p.rel?.affection||0)>=60||['father','mother','sibling','child','spouse','friend'].includes(p.role))lost++;
  }
  /* W108 values slice — stated values vs recorded deeds. S.values are
     bumped by event choices (what the player's life professes); the mirror
     now reads them against the deed record. Gates sit ABOVE/BELOW the
     schema defaults (integrity 60, family 65, ambition 60) so a value that
     never moved cannot accuse or praise: ≥70 means events pushed it up,
     ≤50 means events pushed it down. All thresholds GAME DESIGN, disclosed.
     Tone rule: the mirror states the record; it never scolds. */
  const FAMILY_ROLES=new Set(['father','mother','sibling','child','spouse']);
  let familyShown=0,familyLet=0,brokePromises=0;
  for(const p of people){
    const fam=FAMILY_ROLES.has(p.role);
    for(const m of (p.rel?.memories||[])){
      if(fam&&['helped_money','gift','supported_crisis','visited','kept_promise'].includes(m.kind))familyShown++;
      if(fam&&['refused_help','neglected','insulted','broke_promise'].includes(m.kind))familyLet++;
      if(m.kind==='broke_promise')brokePromises++;
    }
  }
  /* W108 missed opportunities — the record holds the no's, never what they
     would have become. Count resolved event choices whose recorded label is
     a decline; the catalogue's real decline labels start with these verbs
     (checked against src/data/events*.js). Threshold 3, GAME DESIGN. */
  const DECLINE=/^(say no|say not|decline|refuse|turn (it|them|him|her|the offer|that) down|walk away|let it (go|pass)|not now)/i;
  const declined=(S.eventHistory||[]).filter(r=>r&&typeof r.choiceLabel==='string'&&DECLINE.test(r.choiceLabel.trim())).length;
  const vals=S.values||{};
  const famVal=vals.familyDevotion??65,integ=vals.integrity??60,ambVal=vals.ambitionDrive??60;
  const threads=[];
  if(famVal>=70&&familyShown>=3)threads.push({id:'values_family_true',title:'Family is your stated first value, and the record backs it.',detail:`${familyShown} recorded times you showed up for family.`});
  else if(famVal>=70&&familyLet>=2)threads.push({id:'values_family_gap',title:'Family is your stated first value, with hard moments on the record.',detail:`${familyLet} recorded times family was refused, neglected, or let down.`});
  else if(famVal<=50&&familyShown>=3)threads.push({id:'values_family_quiet',title:'You never named family your center, but the record shows you showed up anyway.',detail:`${familyShown} recorded times you showed up for family.`});
  if(integ>=70&&brokePromises>=2)threads.push({id:'values_integrity_gap',title:'Integrity is a stated cornerstone, and broken promises are on the record.',detail:`${brokePromises} recorded broken promises.`});
  const monthsInRole=S.career?.job?.monthsInRole||0;
  if(ambVal>=70&&monthsInRole>=96)threads.push({id:'values_work_gap',title:'Ambition is a stated driver, and the record shows the same seat for years.',detail:`${Math.floor(monthsInRole/12)} years in the current role without a recorded promotion.`});
  if(declined>=3)threads.push({id:'missed',title:`${declined} recorded times you let an offer pass.`,detail:'Offers, asks and invitations you declined. The record holds the no\'s, not what they would have become.'});
  if(showedUp>=2)threads.push({id:'showed_up',title:'You showed up for people.',detail:`${showedUp} recorded times you helped, visited, gave, or kept your word.`});
  if(letDown>=2)threads.push({id:'let_down',title:'Some people remember being let down.',detail:`${letDown} recorded times you refused, neglected, or broke your word.`});
  if(closeBonds>=1)threads.push({id:'bonds',title:`${closeBonds} close ${closeBonds===1?'bond':'bonds'} right now.`,detail:'People whose affection for you runs deep.'});
  if(lapsed>=2)threads.push({id:'lapsed',title:`${lapsed} relationships have gone quiet.`,detail:'No contact for over two years, or a drift already under way.'});
  if(lost>=1)threads.push({id:'lost',title:lost===1?'You have lost someone close.':`You have lost ${lost} people close to you.`,detail:'Deaths recorded in your family and close circle.'});
  const single=!S.relations?.spouseIds?.length&&!(S.relations?.childIds||[]).length;
  if(single&&(S.player?.age||0)>=40){
    if(closeBonds>=2)threads.push({id:'solitude',title:'A life lived unmarried, not unloved.',detail:'No spouse or children on record, and real close bonds besides — chosen solitude, not isolation.'});
    else if(lapsed>=2||letDown>=2)threads.push({id:'isolation',title:'Your circle has been narrowing.',detail:'Few close bonds, and quiet or strained relationships on record.'});
  }
  return{threads,lapsedIds,hasRecords:showedUp+letDown+lost>0||closeBonds>0};
}


/* ---------------------------------------------------------------------------
   W108 slice 2 — the reflection SCENE at a life-stage transition.
   The Looking-back card mirrors; this scene lets the player ANSWER the mirror
   once per chapter (40+), with choices that change real state:
   - "Call the friends who drifted" reuses the drift system's own reach-out
     (socialEnergy cost, honest journal when energy runs out) — the reflection
     IS the contact, no new repair mechanic invented.
   - "Write it down" / "look ahead" record a resolution on S.reflections
     (year, chapter, thread ids, choice) so later-life reflection can quote
     what the player decided — data for the next slice, journalled now.
   Stat nudges (+2 happiness / -2 stress on write-it-down, -1 stress on
   look-ahead) are GAME DESIGN, small, and disclosed here.
   Gates: chapter change (fired from gameLoop where noteChapterChange reports
   the change), age 40+, recorded evidence exists. One per chapter
   (baseId keyed by chapter id, maxPerLife 1); titles carry the chapter name
   so the D3 title cap (3/life) cannot strand a later chapter's scene. */
import { queueScene, recordJournal } from '../core/schema.js';
import { clamp } from '../core/rng.js';
import { reachOutToDriftingFriend } from './socialEnergy.js';

export function queueReflectionScene(S, chapter) {
  if (!S || !chapter || (S.player?.age || 0) < 40) return false;
  const r = computeLifeReflection(S);
  if (!r.hasRecords) return false;
  /* W108 later-life reflection: entering twilight (65+ or retired) is the
     life review — once per life, and it quotes the player's OWN recorded
     resolutions from earlier reflection scenes. */
  if (chapter.id === 'twilight') return queueScene(S, buildLifeReviewScene(S, chapter, r));
  return queueScene(S, buildReflectionScene(S, chapter, r));
}

const RESOLUTION_WORDS = {
  reconnect: 'you called the friends who drifted',
  reflect: 'you wrote down what those years taught you',
  forward: 'you closed the book and looked ahead',
  legacy: 'you passed on what you learned',
  rest: 'you let the record be what it is'
};

function buildLifeReviewScene(S, chapter, r) {
  const names = r.lapsedIds.map(id => S.people[id]?.firstName).filter(Boolean);
  const past = (S.reflections || []).filter(x => x && RESOLUTION_WORDS[x.choice]);
  const pastLine = past.length
    ? ` You have answered this record before: ${past.map(x => `at ${x.year}, ${RESOLUTION_WORDS[x.choice]}`).join('; ')}.`
    : '';
  const lines = r.threads.map(t => t.title).join(' ');
  return {
    key: `life_review_${S.year}`,
    baseId: 'life_review',
    maxPerLife: 1,
    category: 'milestone',
    title: 'A Life, Looked Back On',
    text: `${chapter.name}. The whole record is on the table now. ${lines}${pastLine}${r.lapsedIds.length ? ` ${names.slice(0, 2).join(' and ')}${r.lapsedIds.length > 2 ? ` and ${r.lapsedIds.length - 2} more` : ''} ${r.lapsedIds.length === 1 ? 'is' : 'are'} still out there.` : ''} Nothing here is a verdict — it is what happened. How do you want to hold it?`,
    choices: [
      ...(r.lapsedIds.length ? [{
        label: `Call the ones still here (${r.lapsedIds.length})`,
        effect: (st) => {
          for (const id of r.lapsedIds) {
            const p = st.people[id];
            if (p?.alive) reachOutToDriftingFriend(st, p);
          }
          recordLifeResolution(st, chapter, r, 'reconnect');
        }
      }] : []),
      {
        label: 'Pass on what you learned',
        effect: (st) => {
          st.player.vitals.happiness = clamp(st.player.vitals.happiness + 2, 0, 100);
          recordJournal(st, `You told the people around you what the record of your life taught you — the showed-up times, the no's, the people who drifted. It landed as a gift, not a lecture.`, 'milestone');
          recordLifeResolution(st, chapter, r, 'legacy');
        }
      },
      {
        label: 'Rest — the record is what it is',
        effect: (st) => {
          st.player.vitals.happiness = clamp(st.player.vitals.happiness + 1, 0, 100);
          st.player.vitals.stress = clamp(st.player.vitals.stress - 2, 0, 100);
          recordJournal(st, `You made peace with the record of your life as it stands — the whole of it, none of it a verdict.`, 'milestone');
          recordLifeResolution(st, chapter, r, 'rest');
        }
      }
    ]
  };
}

function buildReflectionScene(S, chapter, r) {
  const names = r.lapsedIds.map(id => S.people[id]?.firstName).filter(Boolean);
  const lapsedLine = r.lapsedIds.length
    ? ` ${names.slice(0, 2).join(' and ')}${r.lapsedIds.length > 2 ? ` and ${r.lapsedIds.length - 2} more` : ''} drifted out of touch.`
    : '';
  const lines = r.threads.map(t => t.title).join(' ');
  return {
    key: `life_reflection_${chapter.id}_${S.year}`,
    baseId: `life_reflection_${chapter.id}`,
    maxPerLife: 1,
    category: 'milestone',
    title: `Looking back — ${chapter.name}`,
    text: `A new chapter begins, and the one behind you is on the record. ${lines}${lapsedLine} What do you do with that?`,
    choices: [
      ...(r.lapsedIds.length ? [{
        label: `Call the ${r.lapsedIds.length === 1 ? 'friend' : 'friends'} who drifted (${r.lapsedIds.length})`,
        effect: (st) => {
          for (const id of r.lapsedIds) {
            const p = st.people[id];
            if (p?.alive) reachOutToDriftingFriend(st, p);
          }
          recordLifeResolution(st, chapter, r, 'reconnect');
        }
      }] : []),
      {
        label: 'Write down what these years taught you',
        effect: (st) => {
          st.player.vitals.happiness = clamp(st.player.vitals.happiness + 2, 0, 100);
          st.player.vitals.stress = clamp(st.player.vitals.stress - 2, 0, 100);
          recordJournal(st, `You sat with what the record of your years shows and wrote it down. It reads like a life, not a verdict.`, 'milestone');
          recordLifeResolution(st, chapter, r, 'reflect');
        }
      },
      {
        label: 'Close the book on it and look ahead',
        effect: (st) => {
          st.player.vitals.stress = clamp(st.player.vitals.stress - 1, 0, 100);
          recordJournal(st, `You closed the book on the last stretch of your life and looked ahead to ${chapter.name}.`, 'milestone');
          recordLifeResolution(st, chapter, r, 'forward');
        }
      }
    ]
  };
}

function recordLifeResolution(S, chapter, r, choice) {
  (S.reflections ??= []).push({
    year: S.year, month: S.month, chapterId: chapter.id, chapterName: chapter.name, choice,
    threads: r.threads.map(t => t.id)
  });
}
