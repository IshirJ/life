#!/usr/bin/env python3
"""Build the redesigned shell into ../ (served at <pages>/next/).

  python3 build.py            # writes ../index.html ../app.js ../app.css ../core.js ../foodworker.js ../sw.js ../manifest.webmanifest

The data, sync, lock, coach and food logic is NOT forked: it is lifted verbatim out of ../../src at build time
(see legacy.py: the legacy files are cut into top-level chunks, and the lists below name the chunks to keep).
Only the interface (ui/*.js, css/*.css) is new. Re-run this script after any change to ../../src to pick up fixes."""
import re,os,sys,json,hashlib
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..')
sys.path.insert(0,HERE)
import legacy
ALL=legacy.index()

# (file, [names]) in legacy load order. A name starting with '~' selects the unnamed chunk that contains the text after it.
WANT=[
('index.html',['KEY','DAYS','esc','uid','pad','iso','today','addDays','dayDiff','wdOf','_FD','fmtDate','fmtLong','C24','fmtTime','ampm','fmtT','relDue','num','fmtN',
  'TYPES','ADDABLE','DEF','db','cleanSettings','ID_OK','safeId','cleanEntries','LOCKED_BLOB','prof','firstName','myInitials','DATA_VER','load','isLocked','FROZEN','freezeStore',
  'CACHE_KEYS','lsWrite','LOADED','save','IDX','idx','of','find','byDue','byDateDesc','sumKcal','sumProt','weights','dayOf','shiftDays','weekDays','toMin',
  'FOODS','lib','mealNow','per','recentFoods','SRCL','fromDb','offFetch','OFF_FAIL','offItem','b64','unb64','LOCK','failState','setFail']),
('secure.js',['E2E','e2eB64','e2eUnb64','KEYDB','e2eImport','e2eDerive','e2eUse','e2eSetKey','e2eForget','e2eLoad','E2E_READY','e2eZip','e2eSeal','e2eErr','e2eOpen','e2eSealSmall']),
('ext.js',['APP_URL','META_K','readJ','meta','saveMeta','saveSync','syncOn','ago','flushNow','SNAP','dailySnap','backupText','cloudBackup','myTZ','api','SV','refreshStatus','b64uBytes','NDEF','NS','enablePush',
  'atLocal','atMin','nextDow','buildSchedule','schedT','pushSchedule','queueSchedule','BOOT_ENC','passOn','cacheRead','cacheWrite','cleanExt','CALC','extOn','dayItems',
  'loadExt','MAILC','httpsOnly','loadMail','relTime','HC','hday','loadHealth','importHealth','widgetAt','nextUp','widgetSummary','pushWidget','afterSave','syncOnHide','onLockOn','onLockWipe',
  'dailyWeights','trendSeries','trendRate','weightDelta','tpls','e1rm','EXH','exHistory','exHistoryBuild','lastSets','EXDB','EXIMG','loadExDB','EXGROUPS','EXEQ','EXPOP','exGroupOf','cap1',
  'weekRange','UNITS','unitG','isFav','toggleFav','REPEATS','meetingOn','nextOcc','projProgress','extDone','isExtDone','cleanExtTitle','calColor','extDue','energyModel',
  'FOCUS','PDEF','PS','fmtDur','fmtDurS','phaseLen','focusLeft','focusElapsedNow','habits','hlog','hCount','hStreak','HABIT_SUGG','STAGES',
  'SYNC_SKIP','SH','LOCK_LS','lsGet','lsSet','SYNCST','hashE','isObjArr','ensureIds','arrKeys','TOMB_DAYS','syncBase','stampSync','restampAll','markRestored','tsE','mergeDocs','canon','docForPush',
  'syncAllowed','syncStatusText','partErr','e2eFresh','syncNow','queueSync','DEVICE','LIVE','liveConnect','liveClose']),
('more.js',['MCATS','~TYPES.expense={','~TYPES.trip={','money','monthKey','WD','parseWhen','cap','parseQuick','addEntry','INBOX_BUSY','pullInbox','LETTERS','letterOf','G','letterFor','gCounted','gOf','gradeCalc','gradeClasses','gpaProj',
  'examsAhead','gNext','freeSlots','AUTO','autoCat','budgets','monthSpend','csvSplit','csvDate','pearson','daySeries','insights','_dayItemsM','CARDS','dueCards','sm2','ivlLabel','PACK','followUps','_buildScheduleM']),
('ui4.js',['readiness','BUS','busNext','etaTxt','projById','projOf','projLabel','projItems','projStats','injlog','medsL','injLogs','~SYNC_SKIP.add(\'_fu\')','leavePlan','LEAVE_T','leaveSync']),
('feat.js',['hmM','mClock','nowM','median','sdev','wakeLog','rhythmData','rhythmWindows','wakeToday','CAF_P','cafLog','CAF_RX','cafDoses','HL','cafAt','bedTs','MG','PM2G','KW2G','groupsOf','MOB','injArea','recovery',
  'PLACES','CURVE','crowdLog','crowdNow','crowdWord','JCOLS','jobCal','jobAutoCal','deadlines','leftParts','leftTxt','inPerson','meetingStarts']),
('journey.js',['JRN','jKcal','jGoal','jWaist','wkStart','jDay','jTrend','jRate','jGym','JMET','JM','jScore']),
('premium.js',['~const _bs=buildSchedule']),
('nutri.js',['FDB','MIC','fdbKey','fdbCmp','fdbParse','fdbId','mic100','foodDetail','micLine','bcVariants','bcLocal']),
('coach.js',['CO_DEF','CO','RATES','PROGS','PROTS','CWD','coIntake','dIso','dAdd','coTrendDaily','CO_MEMO','coModel','coWeekly','coSplit','coMult','coDayTargets','coCheckIn','coAuto','~const _em=energyModel','MIC_U','MIC_G','MIC_KEY','micDay','fmtMic']),
('nov30.js',['LV','LV_C','LV_U','lvOf','lvSet','lvSync','~const _sv30=save','DRINKS','CAF_G','CS2','cafHL','CAF_LINE','cafAt2','sleepPlan','tmS']),
]
# when a name is defined more than once in a file list (index.html and ext.js both define weightDelta…) the later file wins
LATER_WINS={'dayItems','weightDelta','nextUp'}
# text patches applied to the lifted code: paths (the shell lives one folder down) and the few places that touched the old DOM
PATCH=[
 ("fetch('exercises.json')","fetch(ROOT+'exercises.json')"),
 ("fetch(`fdb/d/${sh}.txt`)","fetch(`${ROOT}fdb/d/${sh}.txt`)"),
 ("fetch(`fdb/bc/${p}.txt`)","fetch(`${ROOT}fdb/bc/${p}.txt`)"),
 ("db.entries=seed();","db.entries=[];"),
 ("⏱ Start","Start"),
]
def pick():
    out=[];got=set();missing=[]
    for fn,names in WANT:
        cs=[c for c in ALL if c['file']==fn]
        for n in names:
            if n.startswith('~'):
                hit=[c for c in cs if n[1:] in c['src']]
            else:
                hit=[c for c in cs if c['name']==n]
            if not hit: missing.append(fn+':'+n);continue
            for c in hit:
                out.append((fn,n,c['src']))
    # drop earlier duplicates
    seen={};keep=[]
    for i,(fn,n,src) in enumerate(out):
        if n in LATER_WINS: seen[n]=i
    for i,(fn,n,src) in enumerate(out):
        if n in LATER_WINS and seen[n]!=i: continue
        keep.append((fn,n,src))
    if missing: print('MISSING',missing)
    return keep
def core():
    parts=[open(os.path.join(HERE,'core','pre.js')).read()]
    for fn,n,src in pick(): parts.append(f'/* {fn} */\n{src}')
    parts.append(open(os.path.join(HERE,'core','post.js')).read())
    s='\n'.join(parts)
    for a,b in PATCH:
        if a not in s: print('PATCH NOT FOUND',a)
        s=s.replace(a,b)
    return s
def worker():
    """food search off the main thread: the legacy scoring code, lifted, wrapped in a worker"""
    src=open(os.path.join(legacy.SRC,'ui4.js'),encoding='utf8').read()
    a=src.index("{const cmp=s=>s.toLowerCase().replace(/['’`.\\-&]/g,'')");b=src.index('\n }}',a)+4
    blk=src[a:b]
    nut={c['name']:c['src'] for c in ALL if c['file']=='nutri.js' and c['name']}
    return '\n'.join(['/* generated by build.py: legacy food search (src/ui4.js, src/nutri.js) inside a worker */','let FOODS=null,searchFoods=null;',
        nut['fdbCmp'],nut['fdbParse'],blk,open(os.path.join(HERE,'core','foodworker.js')).read()])
def cat(d,ext):
    fs=sorted(f for f in os.listdir(os.path.join(HERE,d)) if f.endswith(ext))
    return '\n'.join(f'/* ---- {d}/{f} ---- */\n'+open(os.path.join(HERE,d,f),encoding='utf8').read() for f in fs)
def main():
    c=core();w=worker();app=cat('ui','.js');css=cat('css','.css')
    # notebooks keep the classic module (../notes.js); its stylesheet is lifted from src/index.html and fed this shell's tokens
    nb=[l for l in open(os.path.join(legacy.SRC,'index.html'),encoding='utf8').read().split('\n')[:1040] if re.match(r'^(#nb|\.nb-|@media[^{]*\{(#nb|\.nb-))',l) and l.count('{')==l.count('}')]
    css+='\n/* ---- notebooks: classic stylesheet (src/index.html), mapped onto the new tokens ---- */\n:root{--ui:var(--font);--mono:var(--font);--serif:var(--font);--muted:var(--ink3);--accent:var(--blue);--surface2:var(--sunk);--late:var(--red);--bar-ink:var(--ink)}\n'+'\n'.join(nb)+'\n'
    ver=hashlib.sha1((c+w+app+css).encode()).hexdigest()[:8]
    app=app.replace('__VER__',ver)
    open(os.path.join(OUT,'core.js'),'w',encoding='utf8').write(c)
    open(os.path.join(OUT,'foodworker.js'),'w',encoding='utf8').write(w)
    open(os.path.join(OUT,'app.js'),'w',encoding='utf8').write(app)
    open(os.path.join(OUT,'app.css'),'w',encoding='utf8').write(css)
    html=open(os.path.join(HERE,'index.src.html'),encoding='utf8').read().replace('__VER__',ver)
    open(os.path.join(OUT,'index.html'),'w',encoding='utf8').write(html)
    # the root app's cached page can be served at /next/ on a first visit (its service worker falls back to its own index.html):
    # these two tiny files are what that page then loads, and they hand over to this shell's own service worker.
    shim=open(os.path.join(HERE,'core','handover.js')).read()
    open(os.path.join(OUT,'app1.js'),'w').write(shim);open(os.path.join(OUT,'app2.js'),'w').write('/* see app1.js */\n')
    # service worker: push + notification handling is the root app's own code, lifted; caching is this shell's
    swsrc=open(os.path.join(legacy.SRC,'sw.src.js'),encoding='utf8').read()
    push=swsrc[swsrc.index('/* the end-to-end key lives in IndexedDB'):]
    sw=open(os.path.join(HERE,'core','sw.js')).read().replace('__VER__',ver)+'\n'+push
    open(os.path.join(OUT,'sw.js'),'w',encoding='utf8').write(sw)
    open(os.path.join(OUT,'manifest.webmanifest'),'w').write(json.dumps({"name":"Life","short_name":"Life","start_url":"./","scope":"./","display":"standalone",
      "background_color":"#0E1424","theme_color":"#0E1424","icons":[{"src":"../icon-192.png","sizes":"192x192","type":"image/png"},{"src":"../icon-512.png","sizes":"512x512","type":"image/png"}]},indent=1))
    print('built',ver,'core',len(c),'app',len(app),'css',len(css),'worker',len(w))
if __name__=='__main__': main()
