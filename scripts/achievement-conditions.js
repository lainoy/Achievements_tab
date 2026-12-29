/*
 * Achievements Tab
 * Mindustry v8.160.7
 * Optimized local achievement conditions
 */

var Conditions = (function(){

    var MOD = "achievements-tab";
    var DATA_KEY = "achievements-tab-data";
    var DATA_FILE_NAME = "achievements-tab-data.json";
    var DATA_FILE = null;      // основной файл прогресса (папка данных игры, доступна на запись)
    var LEGACY_FILE = null;    // старый файл внутри мода (только чтение, для миграции)

    var data = {
        version: 6,
        achievements: {},
        stats: {},
        blocksBuilt: [],
        unitsBuilt: [],
        flags: {},
        mapBlocks: {},
        mapTransport: {},
        mapId: ""
    };

    var initialized = false;
    var saving = false;
    var dirty = false;
    var saveTick = 0;
    var productionTick = 0;
    var boostTick = 0;
    var languageTick = 0;

    // Сессионные данные (не сохраняются)
    var scatterHits = {};
    var lastAttackWin = 0;
    var launchedWithLoadout = false;
    var noBuildWaves = 0;
    var placedBlockThisMap = false;
    var lastWaveSeen = 0;
    var statusSeen = {};
    var boulderCounted = {};
    var firedEvents = {};
    var fireCount = {};
    var chatField = null;
    var chatMessages = null;
    var chatSearchTick = 0;
    var chatLastText = "";
    var chatLastFirst = null;
    var chatClearedAt = 0;
    var chatSamples = 0;
    var registered = {};
    var prodPrev = {};
    var prodWindow = [];
    var prodTick = 0;
    var neoTick = 0;
    var waveTick = 0;
    var loggedBoost = false;
    var eclipseTaint = {};
    var blockedNotes = {};
    var lastHit = {};
    var lastHitCount = 0;
    var trackedBosses = {};
    var countedUnits = {};
    var unitBaselineWait = 0;
    var unitPollTick = 0;
    var bossTick = 0;
    var chatTick = 0;
    var coreFillTick = 0;
    var groundZeroTick = 0;
    var lastChatFirst = null;
    var lastLaunchCount = 0;

    var updateTick = 0;
    var researchTick = 0;
    var schematicTick = 0;
    var worldTick = 0;
    var powerTick = 0;
    var unitTick = 0;
    var sectorTick = 0;
    var modTick = 0;
    var specialTick = 0;

    // Валун, который игрок начал разбирать.
    // Ключ — координаты тайла, значение — исходный блок.
    var pendingBoulders = {};

    var spiralQueue = [];
    var spiralQueued = {};

    var targets = {
        kill1kEnemies: ["unitsDestroyed", 1000],
        kill100kEnemies: ["unitsDestroyed", 100000],
        launch100kItems: ["itemsLaunched", 100000],
        produce5kMin: ["maxProduction", 5000],
        produce50kMin: ["maxProduction", 50000],
        win10Attack: ["attacksWon", 10],
        win10PvP: ["pvpsWon", 10],
        launch30Times: ["timesLaunched", 30],
        survive100Waves: ["wavesSurvived", 100],
        place10kBlocks: ["blocksBuilt", 10000],
        destroy1kBlocks: ["blocksDestroyed", 1000],
        overheatReactor: ["reactorsOverheated", 1],
        make10maps: ["mapsMade", 10],
        publishMap: ["mapsPublished", 1],
        defeatBoss: ["bossesDefeated", 1],
        control10Sectors: ["sectorsControlled", 10],
        active100Units: ["maxUnitActive", 100],
        build1000Units: ["unitsBuilt", 1000],
        buildAllUnits: ["unitTypesBuilt", 35],
        hostServer10: ["maxPlayersServer", 10],
        create20Schematics: ["schematicsCreated", 20],
        create500Schematics: ["schematicsCreated", 500],
        have10mItems: ["totalCampaignItems", 10000000],
        break100Boulders: ["bouldersDeconstructed", 100],
        break10000Boulders: ["bouldersDeconstructed", 10000]
    };

    var implementedConditions = {
    // Исследования и постройки
    researchRouter: true,
    researchLogic: true,
    researchAll: true,
    obtainTitanium: true,
    obtainThorium: true,
    buildGroundFactory: true,
    buildMendProjector: true,
    buildOverdriveProjector: true,
    buildMeltdownSpectre: true,
    buildWexWater: true,
    allBlocksSerpulo: true,
    allBlocksErekir: true,

    // Боевые действия
    defeatBoss: true,
    issueAttackCommand: true,
    coolTurret: true,
    shockWetEnemy: true,
    useFlameAmmo: true,
    controlTurret: true,
    buildT5: true,
    boostUnit: true,
    suicideBomb: true,
    blastFrozenUnit: true,
    shockwaveTowerUse: true,
    drown: true,
    becomeRouter: true,
    dieExclusion: true,

    // Кампания
    completeSerpulo: true,
    completeErekir: true,
    captureAllSectors: true,
    control10Sectors: true,
    fillCoreAllCampaign: true,

    // Энергия
    store1milPower: true,
    negative10kPower: true,
    positive100kPower: true,
    powerupImpactReactor: true,

    // Транспорт и предметы
    launchItemPad: true,
    launchCoreSchematic: true,
    allTransportOneMap: true,
    dropUnitsCoreZone: true,

    // Секретные и дополнительные
    installMod: true,
    openWiki: true,
    openConsole: true,
    enablePixelation: true,
    fullExperience: true,
    terrainBoost: true,
    hovercraft: true,
    active10Polys: true,
    buildAllUnits: true,
    make10maps: true,
    publishMap: true,
    neoplasmWater: true,
    neoplasiaExplosion: true,
    chainRouters: true,
    circleConveyor: true,
    blastGenerator: true,
    useAnimdustryEmoji: true,
    breakForceProjector: true,

    // Дополнительные достижения из achievements.json
    defeatAttack5Waves: true,
    drop10kitems: true,
    useAccelerator: true,
    downloadMapWorkshop: true,
    survive10WavesNoBlocks: true,
    killEnemyPhaseWall: true,
    destroyScatterFlare: true,
    pickupT5: true,
    killEclipseDuo: true,
    killMassDriver: true,
    routerLanguage: true
};

function hasCondition(id) {
    id = String(id);
    return targets[id] != null || implementedConditions[id] === true;
}

    var t5Units = [
        "omura", "reign", "toxopid",
        "eclipse", "oct", "corvus",
        "navanax", "conquer", "collaris", "disrupt"
    ];

    var transportNames = [
        "conveyor", "titanium-conveyor",
        "plastanium-conveyor", "armored-conveyor",
        "junction", "bridge-conveyor", "phase-conveyor",
        "sorter", "inverted-sorter", "router",
        "overflow-gate", "underflow-gate", "mass-driver",
        "duct", "armored-duct", "duct-router",
        "duct-bridge", "overflow-duct", "underflow-duct",
        "duct-unloader", "unloader", "distributor"
    ];

    // «Мастер распределения»: полный список блоков распределения каждой планеты
    var serpuloTransport = [
        "conveyor", "titanium-conveyor", "plastanium-conveyor", "armored-conveyor",
        "junction", "bridge-conveyor", "phase-conveyor",
        "sorter", "inverted-sorter", "router", "distributor",
        "overflow-gate", "underflow-gate", "unloader", "mass-driver"
    ];

    var erekirTransport = [
        "duct", "armored-duct", "duct-router", "duct-bridge",
        "overflow-duct", "underflow-duct", "duct-unloader"
    ];

    function log(message){
        Log.info("[AchievementsTab] " + message);
    }

    function err(message){
        Log.err("[AchievementsTab] " + message);
    }

    function safe(fn, fallback){
        try{
            return fn();
        }catch(e){
            return fallback;
        }
    }

    // Настройки мода, доступные из консоли: Achivevements.sandbox = true / false
    // Всегда выключено при запуске игры (не сохраняется).
    var options = {};
    var sandboxValue = false;

    try{
        Object.defineProperty(options, "sandbox", {
            enumerable: true,
            get: function(){
                return sandboxValue;
            },
            set: function(value){
                sandboxValue = (value === true || String(value).toLowerCase() == "true");
                log("Achievements in sandbox maps: " + (sandboxValue ? "ON" : "OFF"));
            }
        });
    }catch(e){
        options.sandbox = false;
    }

    // Источник истины — флажок в настройках игры (читается напрямую, без промежуточной синхронизации)
    function sandboxAllowed(){
        if(options.sandbox === true || String(options.sandbox).toLowerCase() == "true") return true;

        try{
            return !!Core.settings.getBool("achievementsTabSandbox", false);
        }catch(e){
            return false;
        }
    }

    // Песочница: карта с бесконечными ресурсами
    function inSandbox(){
        return safe(function(){
            return Vars.state != null && Vars.state.isGame() && !!Vars.state.rules.infiniteResources;
        }, false);
    }

    function sandboxBlocked(){
        return inSandbox() && !sandboxAllowed();
    }

    // Пишет в консоль (раз в 30 секунд на причину), что действие заблокировано песочницей
    function noteBlocked(what){
        var now = Date.now();

        if(blockedNotes[what] != null && now - blockedNotes[what] < 30000) return;

        blockedNotes[what] = now;
        log("Blocked on a sandbox map (" + what + "): turn on 'Earn achievements in sandbox mode' in Settings -> Achievements");
    }

    // Не связаны с игровым процессом: работают и в песочнице
    var sandboxExempt = {
        openWiki: true, openConsole: true, enablePixelation: true, routerLanguage: true,
        installMod: true, useAnimdustryEmoji: true, make10maps: true,
        create20Schematics: true, create500Schematics: true,
        researchRouter: true, researchLogic: true, obtainTitanium: true, obtainThorium: true,
        researchAll: true, fullExperience: true
    };

    // «Игра идёт»: кампания, пользовательская игра, песочница (если разрешена), кроме редактора карт
    function campaign(){
        return safe(function(){
            return Vars.state != null && Vars.state.isGame() && !Vars.state.isEditor() && !sandboxBlocked();
        }, false);
    }

    function freshData(){
        return {
            version: 6,
            achievements: {},
            stats: {},
            blocksBuilt: [],
            unitsBuilt: [],
            flags: {},
            mapBlocks: {},
            mapTransport: {},
            mapId: ""
        };
    }

    function ensureData(){
        if(data == null || typeof data != "object") data = {};

        if(data.achievements == null) data.achievements = {};
        if(data.stats == null) data.stats = {};
        if(data.blocksBuilt == null) data.blocksBuilt = [];
        if(data.unitsBuilt == null) data.unitsBuilt = [];
        if(data.flags == null) data.flags = {};
        if(data.mapBlocks == null) data.mapBlocks = {};
        if(data.mapTransport == null) data.mapTransport = {};
        if(data.mapId == null) data.mapId = "";

        data.version = 6;
    }

    // Запись откладывается: save() только помечает данные изменёнными,
    // а реальная запись на диск делается в flush() (раз в ~5 секунд,
    // при получении достижения и при выходе из игры).
    function save(){
        dirty = true;
    }

    function flush(){
        if(!dirty || saving) return;

        saving = true;

        try{
            var serialized = JSON.stringify(data);

            try{
                if(DATA_FILE != null){
                    DATA_FILE.writeString(serialized, false);
                }
            }catch(e){
                err("File save error: " + e);
            }

            try{
                Core.settings.put(DATA_KEY, serialized);
                Core.settings.forceSave();
            }catch(e){
                err("Settings save error: " + e);
            }

            dirty = false;
        }catch(e){
            err("Serialization error: " + e);
        }finally{
            saving = false;
        }
    }

    function load(){
        var loaded = false;

        try{
            DATA_FILE = Core.settings.getDataDirectory().child(DATA_FILE_NAME);
        }catch(e){
            err("Data directory error: " + e);
        }

        try{
            if(DATA_FILE != null && DATA_FILE.exists()){
                data = JSON.parse(String(DATA_FILE.readString()));
                loaded = true;
            }
        }catch(e){
            err("File load error: " + e);
        }

        if(!loaded){
            try{
                var saved = Core.settings.getString(DATA_KEY, "");

                if(saved != null && String(saved).length > 0){
                    data = JSON.parse(String(saved));
                    loaded = true;
                }
            }catch(e){
                err("Settings load error: " + e);
            }
        }

        if(!loaded){
            try{
                var mod = Vars.mods.getMod(MOD);

                if(mod != null){
                    LEGACY_FILE = mod.root.child("achievement-data.json");

                    if(LEGACY_FILE.exists()){
                        var legacy = JSON.parse(String(LEGACY_FILE.readString()));

                        if(legacy != null && legacy.achievements != null){
                            data = legacy;
                            loaded = true;
                        }
                    }
                }
            }catch(e){
                err("Legacy load error: " + e);
            }
        }

        ensureData();

        if(loaded){
            dirty = true;
            flush();
        }

        log(loaded ? "Saved data loaded" : "New local data created");
    }

    // Полный сброс: стирает файл сохранения и запись в настройках.
    function reset(){
        data = freshData();
        dirty = false;

        pendingBoulders = {};
        spiralQueue = [];
        spiralQueued = {};
        scatterHits = {};
        launchedWithLoadout = false;
        noBuildWaves = 0;
        placedBlockThisMap = false;
        lastWaveSeen = 0;

        try{
            if(DATA_FILE == null){
                DATA_FILE = Core.settings.getDataDirectory().child(DATA_FILE_NAME);
            }

            if(DATA_FILE.exists()) DATA_FILE.delete();
        }catch(e){
            err("Reset file error: " + e);
        }

        try{
            Core.settings.remove(DATA_KEY);
            Core.settings.forceSave();
        }catch(e){
            err("Reset settings error: " + e);
        }

        log("All achievements were reset");
        return true;
    }

    function stat(name){
        return Number(data.stats[String(name)] || 0);
    }

    function setStat(name, value){
        name = String(name);
        value = Number(value);

        if(!isFinite(value)) return;

        if(stat(name) != value){
            data.stats[name] = value;
            save();
        }
    }

    function addStat(name, amount){
        name = String(name);
        amount = Number(amount);

        if(!isFinite(amount) || amount <= 0) return;
        if(sandboxBlocked()){
            noteBlocked("progress");
            return;
        }

        data.stats[name] = stat(name) + amount;
        save();
    }

    function maxStat(name, amount){
        name = String(name);
        amount = Number(amount);

        if(!isFinite(amount)) return;
        if(sandboxBlocked()) return;

        if(amount > stat(name)){
            data.stats[name] = amount;
            save();
        }
    }

    function isDone(id){
        return data.achievements[String(id)] === true;
    }

    function unlock(id){
        id = String(id);

        if(isDone(id)) return false;
        if(sandboxExempt[id] !== true && sandboxBlocked()){
            noteBlocked("unlock " + id);
            return false;
        }

        data.achievements[id] = true;
        save();
        flush();
        log("Unlocked: " + id);

        return true;
    }

    function checkStat(id, name, target){
        if(!isDone(id) && stat(name) >= target){
            unlock(id);
        }
    }

    function checkAllStats(){
        for(var id in targets){
            if(!targets.hasOwnProperty(id)) continue;

            var entry = targets[id];
            var goal = entry[1];

            if(id == "buildAllUnits") goal = unitTypesTarget();

            checkStat(id, entry[0], goal);
        }
    }

    function progress(id){
        var entry = targets[String(id)];

        if(entry == null){
            return {
                current: 0,
                target: 0,
                progress: false
            };
        }

        var current = stat(entry[0]);
        var target = entry[1];

        if(String(id) == "buildAllUnits") target = unitTypesTarget();

        return {
            current: current,
            target: target,
            progress: current > 0 && current < target
        };
    }

    function addUnique(array, value){
        value = String(value);

        if(array.indexOf(value) >= 0) return false;

        array.push(value);
        return true;
    }

    function recordBlock(block){
        if(block == null) return;

        if(addUnique(data.blocksBuilt, String(block.name))){
            save();
        }
    }

    function recordUnit(unit){
        if(unit == null || unit.type == null) return;

        if(addUnique(data.unitsBuilt, String(unit.type.name))){
            save();
        }
    }

    function hasBlock(name){
        return data.blocksBuilt.indexOf(String(name)) >= 0;
    }

    // Принимает имя события (строкой) или класс события.
    // Принимает имя события (строкой) или класс события.
    // Обработчик защищён try/catch, а первое срабатывание события пишется в консоль.
    function on(type, callback){
        try{
            var E = Packages.mindustry.game.EventType;
            var name = typeof type == "string" ? type : String(type);
            var cls = typeof type == "string" ? E[type] : type;

            if(cls == null){
                log("Event not present in this game version: " + name);
                return;
            }

            Events.on(cls, cons(function(e){
                try{
                    fireCount["event:" + name] = (fireCount["event:" + name] || 0) + 1;

                    if(firedEvents[name] !== true){
                        firedEvents[name] = true;
                        log("Event fired for the first time: " + name);
                    }

                    callback(e);
                }catch(error){
                    err("Handler error (" + name + "): " + error);
                }
            }));

            registered["event:" + name] = true;
        }catch(e){
            err("Event registration error: " + e);
        }
    }

    function num(value){
        if(typeof value == "function"){
            try{ value = value(); }catch(e){ return 0; }
        }

        value = Number(value);
        return isFinite(value) ? value : 0;
    }

    // Сумма всех предметов: у ItemModule total — метод, у ItemSeq — поле
    function itemsTotal(items){
        try{
            if(items == null) return 0;

            var value = items.total;

            if(typeof value == "function") value = items.total();

            value = Number(value);
            return isFinite(value) ? value : 0;
        }catch(e){
            return 0;
        }
    }

    function isLocalUnit(unit){
        if(unit == null) return false;

        try{
            return !!unit.isLocal();
        }catch(e){
            return unit.team == Vars.player.team();
        }
    }

    function isBoulderBlock(block){
        if(block == null) return false;

        try{
            if(String(block.name).indexOf("boulder") >= 0) return true;
        }catch(ignore){}

        try{
            return block instanceof Packages.mindustry.world.blocks.environment.Prop &&
                block.breakSound == Sounds.rockBreak;
        }catch(ignore){}

        return false;
    }

    // Блоки дерева исследований планеты (то, что реально можно построить).
    var planetBlockCache = {};

    function planetBlocks(planet){
        if(planet == null) return [];

        var key = String(planet.name);
        if(planetBlockCache[key] != null) return planetBlockCache[key];

        var names = [];
        var seenNodes = {};

        // Исключаем то, что нельзя построить в кампании: ядра, скрытое, служебное и только для песочницы
        function buildableInCampaign(block){
            try{
                if(block instanceof Packages.mindustry.world.blocks.storage.CoreBlock) return false;

                var BV = Packages.mindustry.world.meta.BuildVisibility;
                var vis = block.buildVisibility;

                if(vis == BV.hidden || vis == BV.debugOnly || vis == BV.editorOnly ||
                    vis == BV.sandboxOnly || vis == BV.lightingOnly) return false;

                try{ if(block.isHidden()) return false; }catch(ignore){}
                try{ if(block.requirements.length == 0) return false; }catch(ignore){}

                if(/(^|-)(source|void)$/.test(String(block.name))) return false;
            }catch(e){}

            return true;
        }

        function walk(node){
            if(node == null) return;

            try{
                var content = node.content;

                if(content != null && content instanceof Packages.mindustry.world.Block){
                    var n = String(content.name);

                    if(buildableInCampaign(content) &&
                        !/^build\d+$/.test(n) &&
                        seenNodes[n] !== true){
                        seenNodes[n] = true;
                        names.push(n);
                    }
                }

                var children = node.children;

                if(children != null){
                    for(var i = 0; i < children.size; i++){
                        walk(children.get(i));
                    }
                }
            }catch(e){}
        }

        try{
            walk(planet.techTree);
        }catch(e){
            err("Tech tree walk error: " + e);
        }

        // Если дерево недоступно, кэш не сохраняем, чтобы попробовать позже.
        if(names.length > 0) planetBlockCache[key] = names;

        return names;
    }

    function isBossUnit(unit){
        if(unit == null) return false;

        try{
            if(unit.isBoss()) return true;
        }catch(ignore){}

        try{
            return !!unit.hasEffect(StatusEffects.boss);
        }catch(ignore){}

        return false;
    }

    function isDeadUnit(unit){
        try{
            if(unit.dead === true) return true;
            return Number(unit.health) <= 0;
        }catch(e){
            return false;
        }
    }

    function describeBullet(bullet){
        var info = {block: "", deflect: false, massDriver: false};

        try{
            var owner = bullet.owner;

            if(owner != null && owner.block != null){
                info.block = String(owner.block.name);
                info.deflect = Number(owner.block.chanceDeflect) > 0 &&
                    owner.team == Vars.player.team();
            }
        }catch(ignore){}

        try{
            info.massDriver = bullet.type instanceof Packages.mindustry.entities.bullet.MassDriverBolt;
        }catch(ignore){}

        // Резерв: снаряд выпущен электромагнитной катапультой или называется MassDriverBolt
        if(!info.massDriver){
            if(info.block == "mass-driver") info.massDriver = true;

            try{
                if(String(bullet.type.getClass().getSimpleName()).indexOf("MassDriver") >= 0) info.massDriver = true;
            }catch(ignore){}
        }

        return info;
    }

    // Особые убийства: вызывается при смерти вражеской единицы
    function evaluateKill(unit, hit){
        if(unit == null || hit == null) return;

        try{
            if(hit.deflect) unlock("killEnemyPhaseWall");
            // «Затмение» должно быть уничтожено только «Двойной турелью»: любой другой урон портит попытку
            var tainted = hit.tainted === true || eclipseTaint[String(unit.id)] === true;

            if(hit.block == "duo" && unit.type == UnitTypes.eclipse && !tainted) unlock("killEclipseDuo");
            if(hit.massDriver){
                log("Lethal Payload: enemy unit killed by a mass driver projectile");
                unlock("killMassDriver");
            }
        }catch(e){
            err("Kill evaluation error: " + e);
        }
    }

    function countBuiltUnit(unit){
        if(unit == null || unit.type == null) return;
        if(unit.team != Vars.player.team()) return;

        var id = String(unit.id);
        if(countedUnits[id] === true) return;
        countedUnits[id] = true;

        addStat("unitsBuilt", 1);
        recordUnit(unit);
        setStat("unitTypesBuilt", serpuloUnitsBuilt());

        if(t5Units.indexOf(String(unit.type.name)) >= 0){
            unlock("buildT5");
        }

        checkAllStats();
    }

    function snapshotUnits(){
        countedUnits = {};

        try{
            Groups.unit.each(cons(function(unit){
                countedUnits[String(unit.id)] = true;
            }));
        }catch(e){}
    }

    // Резервный подсчёт построенных единиц (если событие не пришло)
    function pollBuiltUnits(){
        try{
            if(!Vars.state.isGame()) return;

            if(unitBaselineWait > 0){
                unitBaselineWait -= 30;
                if(unitBaselineWait <= 0) snapshotUnits();
                return;
            }

            Groups.unit.each(cons(function(unit){
                if(unit == null || unit.team != Vars.player.team()) return;
                if(countedUnits[String(unit.id)] === true) return;

                var fromCore = false;

                try{ fromCore = !!unit.spawnedByCore || unit.isPlayer(); }catch(ignore){}

                if(fromCore){
                    countedUnits[String(unit.id)] = true;
                    return;
                }

                countBuiltUnit(unit);
            }));
        }catch(e){
            err("Unit poll error: " + e);
        }
    }

    // Резервное отслеживание: боссы и статусы «мокрый/шок» у вражеских единиц
    function trackBosses(){
        try{
            if(!Vars.state.isGame()){
                trackedBosses = {};
                statusSeen = {};
                return;
            }

            var present = {};
            var now = Date.now();
            var count = 0;

            Groups.unit.each(cons(function(unit){
                if(unit == null || unit.team == Vars.player.team()) return;

                var id = String(unit.id);

                if(isBossUnit(unit)){
                    present[id] = true;
                    trackedBosses[id] = unit;
                }

                try{
                    var wet = unit.hasEffect(StatusEffects.wet);
                    var shocked = unit.hasEffect(StatusEffects.shocked);

                    if(wet || shocked){
                        var rec = statusSeen[id];

                        if(rec == null){
                            rec = {wet: 0, shock: 0};
                            statusSeen[id] = rec;
                            count++;
                        }

                        if(wet) rec.wet = now;
                        if(shocked) rec.shock = now;
                    }
                }catch(ignore){}
            }));

            if(count > 1500) statusSeen = {};

            for(var id in trackedBosses){
                if(!trackedBosses.hasOwnProperty(id) || present[id]) continue;

                var unit = trackedBosses[id];
                delete trackedBosses[id];

                if(isDeadUnit(unit)){
                    addStat("bossesDefeated", 1);
                    unlock("defeatBoss");
                    checkAllStats();
                }
            }
        }catch(e){
            err("Boss tracking error: " + e);
        }
    }

    // Зона высадки врагов: рядом с точкой появления наземных врагов
    function inDropZone(unit){
        try{
            var radius = Number(Vars.state.rules.dropZoneRadius) + 16;
            var spawns = Vars.spawner.getSpawns();

            for(var i = 0; i < spawns.size; i++){
                var tile = spawns.get(i);

                if(unit.within(tile.worldx(), tile.worldy(), radius)) return true;
            }
        }catch(e){}

        return false;
    }

    // Вспышка: неоплазма на блоке с водой (резервная проверка по лужам)
    function checkNeoplasmWater(){
        if(isDone("neoplasmWater")) return;

        try{
            var found = false;

            Groups.puddle.each(cons(function(puddle){
                if(found || puddle == null || puddle.liquid != Liquids.neoplasm) return;

                var tile = puddle.tile;

                if(tile != null && tile.build != null && tile.build.liquids != null &&
                    tile.build.liquids.get(Liquids.water) > 0.01){
                    found = true;
                }
            }));

            if(found) unlock("neoplasmWater");
        }catch(e){}
    }

    // Производство без данных сектора: приток предметов в ядра за последние 60 секунд
    function sampleProduction(){
        try{
            var gain = 0;

            Vars.player.team().cores().each(cons(function(core){
                Vars.content.items().each(cons(function(item){
                    var key = String(core.id) + ":" + String(item.id);
                    var current = num(core.items.get(item));
                    var previous = prodPrev[key];

                    if(previous != null && current > previous) gain += current - previous;
                    prodPrev[key] = current;
                }));
            }));

            prodWindow.push(gain);
            if(prodWindow.length > 60) prodWindow.shift();

            var sum = 0;
            for(var i = 0; i < prodWindow.length; i++) sum += prodWindow[i];

            maxStat("maxProduction", Math.floor(sum));
            checkStat("produce5kMin", "maxProduction", 5000);
            checkStat("produce50kMin", "maxProduction", 50000);
        }catch(e){
            err("Production sample error: " + e);
        }
    }

    var lastPvpWin = 0;

    // Победа в режиме атаки: считается один раз; «Блиц» — не позже 5-й волны
    function countAttackWin(){
        var now = Date.now();
        if(now - lastAttackWin < 3000) return;

        lastAttackWin = now;
        addStat("attacksWon", 1);

        var wave = Number(Vars.state.wave);
        log("Attack win counted on wave " + wave);

        // «5 волн или меньше»: счётчик волн не превышает 6
        if(wave <= 6){
            unlock("defeatAttack5Waves");
        }

        checkAllStats();
    }

    function countPvpWin(){
        var now = Date.now();
        if(now - lastPvpWin < 3000) return;

        lastPvpWin = now;
        addStat("pvpsWon", 1);
        checkAllStats();
        log("PvP win counted: " + stat("pvpsWon") + "/10");
    }


    // Запуск на сектор другой планеты возможен только через межпланетный ускоритель
    // Ускорение: в межпланетном ускорителе сформировано ядро «Атом»
    // (внутри достаточно ресурсов и энергии — ускоритель работает на полную мощность)
    var acceleratorLogged = false;

    function checkAccelerator(){
        if(isDone("useAccelerator")) return;

        try{
            var found = false;
            var team = Vars.player.team();

            Groups.build.each(cons(function(building){
                if(found || building == null || building.team != team) return;
                if(String(building.block.name) != "interplanetary-accelerator") return;

                var efficiency = Number(building.efficiency);
                var heat = Number(building.heat);

                if(!acceleratorLogged){
                    acceleratorLogged = true;
                    log("Interplanetary Accelerator found: efficiency=" + efficiency + ", heat=" + heat);
                }

                if(efficiency >= 0.99 || heat >= 0.95) found = true;
            }));

            if(found) unlock("useAccelerator");
        }catch(e){
            err("Accelerator check: " + e);
        }
    }

    function countLaunch(){
        var now = Date.now();
        if(now - lastLaunchCount < 3000) return;

        lastLaunchCount = now;
        addStat("timesLaunched", 1);
        checkAllStats();
    }

    // Читает последние сообщения чата (резервный способ для :alphachan:)
    // Распознаёт :alphachan: в любом виде: текстом, глифом смайла или как слово
    function hasAlphachan(text){
        if(text == null) return false;

        var value = String(text).toLowerCase();
        if(value.length == 0) return false;

        if(value.indexOf(":alphachan:") >= 0 || value.indexOf("alphachan") >= 0) return true;

        try{
            var glyph = String(Packages.mindustry.ui.Fonts.getUnicodeStr("alphachan"));
            if(glyph.length > 0 && String(text).indexOf(glyph) >= 0) return true;
        }catch(ignore){}

        return false;
    }

    function sampleChat(source, text){
        if(chatSamples >= 8) return;

        var value = String(text);
        if(value.length == 0) return;

        chatSamples++;

        var codes = [];
        for(var i = 0; i < value.length && i < 24; i++) codes.push(value.charCodeAt(i));

        log("Chat sample (" + source + "): \"" + value + "\" codes=" + codes.join(","));
    }

    function findChatInternals(){
        try{
            var frag = Vars.ui.chatfrag;
            if(frag == null) return;

            if(chatField == null){
                try{ chatField = Packages.arc.util.Reflect.get(frag, "chatfield"); }catch(ignore){}
            }

            if(chatMessages == null){
                try{ chatMessages = Packages.arc.util.Reflect.get(frag, "messages"); }catch(ignore){}
            }
        }catch(e){}
    }

    // Резерв без событий: следим за полем ввода чата.
    // Enter (или очистка поля при новом сообщении) с :alphachan: в тексте = отправлено.
    function pollChat(){
        try{
            if(chatField == null || chatMessages == null){
                chatSearchTick++;

                if(chatSearchTick >= 120){
                    chatSearchTick = 0;
                    findChatInternals();
                }
            }

            var text = "";

            if(chatField != null){
                text = String(chatField.getText());

                if(text.length > 0 && text != chatLastText && hasAlphachan(text)){
                    sampleChat("input", text);
                }
            }

            var enter = false;

            try{
                enter = Core.input.keyTap(Packages.arc.input.KeyCode.enter) ||
                    Core.input.keyTap(Packages.arc.input.KeyCode.numpadEnter);
            }catch(ignore){}

            if(enter && hasAlphachan(chatLastText)){
                unlock("useAnimdustryEmoji");
            }

            // Мобильные: поле очистилось, и в чате появилось новое сообщение
            var first = null;

            if(chatMessages != null && chatMessages.size > 0){
                first = String(chatMessages.first());
            }

            if(chatLastText.length > 0 && text.length == 0){
                chatClearedAt = Date.now();
            }

            if(first != null && first !== chatLastFirst){
                chatLastFirst = first;

                if(hasAlphachan(first)){
                    sampleChat("message", first);

                    var mine = "";
                    try{ mine = String(Packages.arc.util.Strings.stripColors(Vars.player.name)); }catch(ignore){}

                    if(mine.length == 0 || first.indexOf(mine) >= 0 || Date.now() - chatClearedAt < 3000){
                        unlock("useAnimdustryEmoji");
                    }
                }
            }

            chatLastText = text;
        }catch(e){}
    }

    // «Робототехник»: только боевые и вспомогательные единицы Серпуло (без ядерных, Эрекир и служебных)
    var serpuloUnitNames = [
        "dagger", "mace", "fortress", "scepter", "reign",
        "nova", "pulsar", "quasar", "vela", "corvus",
        "crawler", "atrax", "spiroct", "arkyid", "toxopid",
        "flare", "horizon", "zenith", "antumbra", "eclipse",
        "mono", "poly", "mega", "quad", "oct",
        "risso", "minke", "bryde", "sei", "omura",
        "retusa", "oxynoe", "cyerce", "aegires", "navanax"
    ];

    function unitTypesTarget(){
        return serpuloUnitNames.length;
    }

    // Сколько типов единиц Серпуло уже построено
    function serpuloUnitsBuilt(){
        var count = 0;

        for(var i = 0; i < serpuloUnitNames.length; i++){
            if(data.unitsBuilt.indexOf(serpuloUnitNames[i]) >= 0) count++;
        }

        return count;
    }

    function trigger(name, id, requireCampaign, extra, condition){
        try{
            var value = Trigger[name];

            if(value == null){
                log("Trigger not present in this game version: " + name);
                return;
            }

            Events.run(value, run(function(){
                try{
                    fireCount["trigger:" + name] = (fireCount["trigger:" + name] || 0) + 1;

                    if(firedEvents["trigger:" + name] !== true){
                        firedEvents["trigger:" + name] = true;
                        log("Trigger fired for the first time: " + name);
                    }

                    if(requireCampaign === true && !campaign()) return;
                    if(condition != null && !condition()) return;
                    if(extra != null) extra();
                    unlock(id);
                }catch(error){
                    err("Trigger handler error (" + name + "): " + error);
                }
            }));

            registered["trigger:" + name] = true;
        }catch(e){
            err("Trigger error " + name + ": " + e);
        }
    }

    function contentUnlocked(type, name){
        return safe(function(){
            var content = Vars.content.getByName(type, name);
            return content != null && content.unlocked();
        }, false);
    }

    // --------------------------------------------------
    // MODS
    // --------------------------------------------------

    function updateMods(){
        try{
            var count = 0;

            Vars.mods.list().each(cons(function(m){
                if(m == null || String(m.name) == MOD) return;

                try{ if(m.meta != null && m.meta.hidden) return; }catch(ignore){}
                try{ if(!m.enabled()) return; }catch(ignore){}

                count++;
            }));

            // «Модифицированный»: мод достижений сам является модом
            unlock("installMod");
        }catch(e){
            err("Mod scan error: " + e);
        }
    }

    // Секретная локаль «Router»
    function updateLanguage(){
        try{
            var saved = String(Core.settings.getString("locale", "")).toLowerCase();
            var current = safe(function(){
                return String(Core.bundle.getLocale().toString()).toLowerCase();
            }, "");

            if(saved.indexOf("router") >= 0 || current.indexOf("router") >= 0){
                unlock("routerLanguage");
            }
        }catch(e){
            err("Language scan error: " + e);
        }
    }

    // --------------------------------------------------
    // RESEARCH
    // --------------------------------------------------

    // Всё содержимое деревьев исследований Серпуло и Эрекир: блоки, единицы, ресурсы, жидкости, сектора.
    // Единицы ядра в дерево не входят, поэтому не требуются.
    function techContents(){
        var list = [];
        var seen = {};

        function add(content){
            if(content == null) return;

            try{
                if(content.minfo.mod != null) return;
            }catch(ignore){}

            var key = "";

            try{
                key = String(content.getContentType()) + ":" + String(content.name);
            }catch(e){
                key = String(content.name);
            }

            if(seen[key] === true) return;
            seen[key] = true;
            list.push(content);
        }

        function walk(node, depth){
            if(node == null || depth > 80) return;

            add(node.content);

            try{
                var children = node.children;

                if(children != null){
                    for(var i = 0; i < children.size; i++) walk(children.get(i), depth + 1);
                }
            }catch(ignore){}
        }

        try{
            var all = Packages.mindustry.content.TechTree.all;

            for(var i = 0; i < all.size; i++) add(all.get(i).content);
        }catch(ignore){}

        try{ walk(Planets.serpulo.techTree, 0); }catch(ignore){}
        try{ walk(Planets.erekir.techTree, 0); }catch(ignore){}

        return list;
    }

    function updateResearch(){
        try{
            if(contentUnlocked(Packages.mindustry.ctype.ContentType.block, "router")){
                unlock("researchRouter");
            }

            if(contentUnlocked(Packages.mindustry.ctype.ContentType.block, "micro-processor")){
                unlock("researchLogic");
            }

            if(contentUnlocked(Packages.mindustry.ctype.ContentType.item, "titanium")){
                unlock("obtainTitanium");
            }

            if(contentUnlocked(Packages.mindustry.ctype.ContentType.item, "thorium")){
                unlock("obtainThorium");
            }

            var contents = techContents();
            var complete = contents.length > 0;

            for(var i = 0; i < contents.length; i++){
                try{
                    if(!contents[i].unlocked()){
                        complete = false;
                        break;
                    }
                }catch(ignore){}
            }

            if(complete) unlock("researchAll");
        }catch(e){
            err("Research scan error: " + e);
        }
    }

    // --------------------------------------------------
    // SCHEMATICS
    // --------------------------------------------------

    function updateSchematics(){
        try{
            if(Vars.schematics == null) return;

            var schematics = Vars.schematics.all();
            if(schematics == null) return;

            var count = 0;

            for(var i = 0; i < schematics.size; i++){
                var schematic = schematics.get(i);

                if(schematic == null || schematic.mod != null) continue;
                if(Vars.schematics.isDefaultLoadout(schematic)) continue;

                count++;
            }

            setStat("schematicsCreated", count);
            checkStat("create20Schematics", "schematicsCreated", 20);
            checkStat("create500Schematics", "schematicsCreated", 500);
        }catch(e){
            err("Schematic scan error: " + e);
        }
    }

    // --------------------------------------------------
    // MAP DATA
    // --------------------------------------------------

    function currentMapId(){
        return safe(function(){
            var map = Vars.state.map;
            if(map == null) return "unknown";

            return String(map.name()) + "_" +
                Number(Vars.world.width()) + "x" +
                Number(Vars.world.height());
        }, "unknown");
    }

    function prepareMapData(){
        var id = currentMapId();

        if(data.mapId != id){
            data.mapId = id;
            data.mapBlocks = {};
            data.mapTransport = {};
            save();
        }
    }

    function isTransport(block){
        if(block == null) return false;
        return transportNames.indexOf(String(block.name)) >= 0;
    }

    function recordMapBlock(block){
        if(block == null) return;

        prepareMapData();

        var name = String(block.name);
        data.mapBlocks[name] = true;

        if(isTransport(block)){
            data.mapTransport[name] = true;
        }
    }

    function allTransportBuilt(list){
        for(var i = 0; i < list.length; i++){
            if(data.mapTransport[list[i]] !== true) return false;
        }

        return true;
    }

    // Все блоки распределения одной планеты построены на одной карте (список явный, без дерева исследований)
    function checkDistribution(){
        if(!campaign()) return;

        try{
            prepareMapData();

            if(allTransportBuilt(serpuloTransport) || allTransportBuilt(erekirTransport)){
                unlock("allTransportOneMap");
            }
        }catch(e){
            err("Transport scan error: " + e);
        }
    }

    // --------------------------------------------------
    // BLOCK RECORDING
    // --------------------------------------------------

    function checkRouterNeighbors(tile){
        if(tile == null) return false;

        try{
            for(var i = 0; i < 4; i++){
                var nearby = tile.nearby(i);

                if(nearby != null && nearby.block() == Blocks.router){
                    unlock("chainRouters");
                    return true;
                }
            }
        }catch(e){
            err("Router neighbor check error: " + e);
        }

        return false;
    }

    // Неуязвимый: «Испепелитель», «Спектр» и «Знамение» — все три построены на одной карте
    function checkSpecialBlocks(){
        try{
            prepareMapData();

            var names = ["meltdown", "spectre", "foreshadow"];

            for(var i = 0; i < names.length; i++){
                if(data.mapBlocks[names[i]] !== true) return;
            }

            log("Invulnerable: meltdown, spectre and foreshadow are all built on this map");
            unlock("buildMeltdownSpectre");
        }catch(e){
            err("Invulnerable check: " + e);
        }
    }

    function updateLoadedBlocks(){
        if(!campaign()) return;

        try{
            prepareMapData();

            var team = Vars.player.team();

            Groups.build.each(cons(function(building){
                if(building == null || building.team != team) return;

                var block = building.block;

                if(block == null || block == Blocks.air) return;
                if(/^build\d+$/.test(String(block.name))) return;

                recordBlock(block);
                recordMapBlock(block);
            }));

            checkSpecialBlocks();
            checkDistribution();
        }catch(e){
            err("Loaded block scan error: " + e);
        }
    }

    function updateAllBlocksOnPlanet(){
        try{
            var planets = [
                [Planets.serpulo, "allBlocksSerpulo"],
                [Planets.erekir, "allBlocksErekir"]
            ];

            for(var p = 0; p < planets.length; p++){
                if(isDone(planets[p][1])) continue;

                var required = planetBlocks(planets[p][0]);
                if(required.length == 0) continue;

                var all = true;

                for(var i = 0; i < required.length; i++){
                    if(data.blocksBuilt.indexOf(required[i]) < 0){
                        all = false;
                        break;
                    }
                }

                if(all) unlock(planets[p][1]);
            }
        }catch(e){
            err("Planet block scan error: " + e);
        }
    }

    // --------------------------------------------------
    // CONVEYOR SPIRAL
    // --------------------------------------------------

    function isConveyor(block){
        if(block == null) return false;

        var name = String(block.name);

        return name == "conveyor" ||
            name == "titanium-conveyor" ||
            name == "armored-conveyor";
    }

    function tileKey(tile){
        return String(Number(tile.x)) + ":" + String(Number(tile.y));
    }

    function queueSpiralCheck(tile){
        if(tile == null) return;

        var key = tileKey(tile);

        if(spiralQueued[key]) return;

        spiralQueued[key] = true;
        spiralQueue.push({
            x: Number(tile.x),
            y: Number(tile.y),
            key: key
        });
    }

    function checkConveyorSpiral(start){
        if(start == null || !isConveyor(start.block())) return;

        try{
            var seen = {};
            var current = start;
            var steps = 0;
            var maxSteps = 512;

            while(current != null && steps < maxSteps){
                if(!isConveyor(current.block())) return;

                var key = tileKey(current);

                if(seen[key]){
                    unlock("circleConveyor");
                    return;
                }

                seen[key] = true;

                var rotation = Number(current.build.rotation) & 3;
                current = current.nearby(rotation);
                steps++;
            }
        }catch(e){
            err("Conveyor spiral check error: " + e);
        }
    }

    function processSpiralQueue(){
        var processed = 0;

        while(spiralQueue.length > 0 && processed < 4){
            var entry = spiralQueue.shift();
            delete spiralQueued[entry.key];
            processed++;

            try{
                var tile = Vars.world.tile(entry.x, entry.y);

                if(tile != null){
                    checkConveyorSpiral(tile);
                }
            }catch(e){
                err("Spiral queue error: " + e);
            }
        }
    }

    // --------------------------------------------------
    // POWER
    // --------------------------------------------------

    function updatePowerNetworks(){
        if(!campaign()) return;

        try{
            var checked = {};

            Groups.build.each(cons(function(building){
                try{
                    if(building == null || building.power == null) return;

                    var graph = building.power.graph;
                    if(graph == null) return;

                    var id = String(graph.hashCode());

                    if(checked[id]) return;
                    checked[id] = true;

                    var stored = Number(graph.getBatteryStored());
                    // getPowerBalance() возвращает значение за тик, в игре показывается в секунду
                    var balance = Number(graph.getPowerBalance()) * 60;

                    if(stored >= 1000000){
                        unlock("store1milPower");
                    }

                    if(balance <= -10000){
                        unlock("negative10kPower");
                    }

                    if(balance >= 100000){
                        unlock("positive100kPower");
                    }
                    
                }catch(e){}
            }));
        }catch(e){
            err("Power network scan error: " + e);
        }
    }


    // --------------------------------------------------
    // UNITS
    // --------------------------------------------------

    function updateUnits(){
        if(!campaign()) return;

        try{
            var active = 0;
            var polys = 0;

            Groups.unit.each(cons(function(unit){
                if(unit.team != Vars.player.team()) return;

                active++;

                if(String(unit.type.name) == "poly"){
                    polys++;
                }

                recordUnit(unit);

                if(t5Units.indexOf(String(unit.type.name)) >= 0){
                    unlock("buildT5");
                }
            }));

            maxStat("maxUnitActive", active);
            checkStat("active100Units", "maxUnitActive", 100);

            if(polys >= 10) unlock("active10Polys");

            setStat("unitTypesBuilt", serpuloUnitsBuilt());
            checkAllStats();
        }catch(e){
            err("Unit update error: " + e);
        }
    }

    // --------------------------------------------------
    // SPECIAL ACHIEVEMENTS
    // --------------------------------------------------

    /*
     * Terrain Boost:
     * Блок получает бонус от поверхности (атрибут пола > 0):
     * культиватор на мхе, термогенератор на жерле, экстрактор воды и т.д.
     */
    var boostFloors = {
        "cultivator": ["moss", "spore-moss", "sporeMoss"],
        "oil-extractor": ["shale", "tar"],
        "silicon-crucible": ["basalt", "magma", "magmarock", "hotrock", "slag"]
    };

    function hasTerrainBoost(building){
        try{
            var block = building.block;
            if(block == null) return false;

            var tile = building.tile;
            if(tile == null) return false;

            // 1) атрибут поверхности
            try{
                if(block.attribute != null){
                    var sum = 0;

                    try{
                        sum = Number(block.sumAttribute(block.attribute, tile.x, tile.y));
                    }catch(e1){
                        sum = Number(building.sumAttribute(block.attribute, tile.x, tile.y));
                    }

                    if(sum > 0) return true;
                }
            }catch(ignore){}

            // 2) конкретные блоки на конкретных поверхностях (по всей площади блока)
            var floors = boostFloors[String(block.name)];
            if(floors == null) return false;

            var size = Number(block.size);
            var offset = Math.floor((size - 1) / 2);

            for(var dx = 0; dx < size; dx++){
                for(var dy = 0; dy < size; dy++){
                    var t = Vars.world.tile(tile.x - offset + dx, tile.y - offset + dy);
                    if(t == null) continue;

                    var floor = t.floor();
                    if(floor != null && floors.indexOf(String(floor.name)) >= 0) return true;
                }
            }
        }catch(e){}

        return false;
    }

    function checkTerrainBoost(){
        if(isDone("terrainBoost")) return;

        try{
            var found = false;
            var team = Vars.player.team();

            Groups.build.each(cons(function(building){
                if(found || building == null || building.team != team) return;
                if(hasTerrainBoost(building)) found = true;
            }));

            if(found) unlock("terrainBoost");
        }catch(e){
            err("Terrain Boost check: " + e);
        }
    }

    /*
     * Hovercraft:
     * Elude должен находиться над жидкостью.
     */
    function checkHovercraft(){
        if(!campaign() || isDone("hovercraft")) return;

        try{
            Groups.unit.each(cons(function(unit){
                if(unit == null) return;
                if(unit.team != Vars.player.team()) return;
                if(unit.type != UnitTypes.elude) return;

                var floor = unit.floorOn();

                if(floor != null && floor.isLiquid){
                    unlock("hovercraft");
                }
            }));
        }catch(e){
            err("Hovercraft check: " + e);
        }
    }

    /*
     * Airborne: игрок поднимает наземную единицу в воздух (взлёт).
     */
    function checkBoost(){
        if(isDone("boostUnit")) return;

        try{
            var found = false;
            var team = Vars.player.team();

            // Любая своя единица, умеющая взлетать (в том числе по команде взлёта)
            Groups.unit.each(cons(function(unit){
                if(found || unit == null || unit.team != team) return;
                if(unit.type == null || !unit.type.canBoost) return;

                if(!loggedBoost){
                    loggedBoost = true;
                    log("Boost-capable unit detected: " + unit.type.name);
                }

                if(Number(unit.elevation) > 0.3) found = true;
            }));

            if(found) unlock("boostUnit");
        }catch(e){
            err("Boost check: " + e);
        }
    }

    /*
     * Production: суммарная выработка предметов в минуту в текущем секторе.
     */
    function updateProduction(){
        if(!campaign()) return;

        try{
            var sector = Vars.state.rules.sector;
            if(sector == null || sector.info == null || sector.info.production == null) return;

            var sum = 0;
            var production = sector.info.production;

            Vars.content.items().each(cons(function(item){
                var stat = production.get(item);

                if(stat != null) sum += num(stat.mean);
            }));

            // mean — предметов в секунду
            maxStat("maxProduction", Math.floor(sum * 60));
            checkStat("produce5kMin", "maxProduction", 5000);
            checkStat("produce50kMin", "maxProduction", 50000);
        }catch(e){
            err("Production scan error: " + e);
        }
    }

    // --------------------------------------------------
    // ITEMS / SECTORS
    // --------------------------------------------------

    function updateItems(){
        if(!campaign()) return;

        try{
            var total = 0;
            var cores = Vars.state.rules.defaultTeam.cores();

            cores.each(cons(function(core){
                if(core != null && core.items != null){
                    total += itemsTotal(core.items);
                }
            }));

            maxStat("totalCampaignItems", total);
            checkStat("have10mItems", "totalCampaignItems", 10000000);
        }catch(e){
            err("Item update error: " + e);
        }
    }

    // Collector: ядро заполнено до максимума каждым предметом планеты.
    var serpuloItemNames = [
        "copper", "lead", "metaglass", "graphite", "sand", "coal", "titanium",
        "thorium", "scrap", "silicon", "plastanium", "phase-fabric",
        "surge-alloy", "spore-pod", "blast-compound", "pyratite"
    ];

    // Реальная вместимость ядра. getMaximumAccepted() в кампании возвращает ёмкость ×20
    // (лишнее сжигается), поэтому достичь её невозможно.
    function coreCapacity(core){
        var capacity = num(core.storageCapacity);

        if(capacity <= 0){
            try{ capacity = num(core.block.itemCapacity); }catch(ignore){}
        }

        return capacity > 0 ? capacity : 4000;
    }


    // Collector: ядро Серпуло заполнено до максимума каждым предметом (в любое время)
    function updateCoreFill(){
        if(isDone("fillCoreAllCampaign")) return;

        try{
            var found = false;

            Vars.player.team().cores().each(cons(function(core){
                if(found || core == null) return;

                if(String(core.block.name).indexOf("core-") != 0) return;

                var all = true;
                var checked = 0;

                for(var i = 0; i < serpuloItemNames.length; i++){
                    var item = Vars.content.item(serpuloItemNames[i]);
                    if(item == null) continue;

                    checked++;

                    if(core.items.get(item) < coreCapacity(core)){
                        all = false;
                        break;
                    }
                }

                if(all && checked > 0) found = true;
            }));

            if(found) unlock("fillCoreAllCampaign");
        }catch(e){
            err("Core fill scan error: " + e);
        }
    }

    var missingStorySectors = [];

    function updateSectors(){
        try{
            var controlled = 0;

            Planets.serpulo.sectors.each(cons(function(sector){
                if(sector.hasBase()) controlled++;
            }));

            maxStat("sectorsControlled", controlled);
            checkStat("control10Sectors", "sectorsControlled", 10);

            // Сюжетные сектора (пресеты). «Захвачен» — признак игры, а не просто наличие базы
            var presets = 0;
            var captured = 0;
            var missing = [];

            Vars.content.sectors().each(cons(function(preset){
                if(preset == null) return;

                var sector = preset.sector;
                var done = false;
                var name = String(preset.name);

                try{ done = !!sector.info.wasCaptured; }catch(ignore){}

                if(!done){
                    try{ done = !!sector.isCaptured(); }catch(ignore){}
                }

                if(preset.planet == Planets.serpulo){
                    presets++;

                    if(done) captured++;
                    else missing.push(name);
                }

                if(done){
                    // Финальные сектора планет
                    if(name == "planetaryTerminal") unlock("completeSerpulo");
                    if(name == "origin") unlock("completeErekir");
                }
            }));

            missingStorySectors = missing;

            if(presets > 0 && captured >= presets) unlock("captureAllSectors");
        }catch(e){
            err("Sector scan error: " + e);
        }
    }

    function updateCampaignSectorInfo(){
        try{
            var total = 0;

            function scanPlanet(planet){
                if(planet == null) return;

                planet.sectors.each(cons(function(sector){
                    if(!sector.hasBase() && !sector.isBeingPlayed()) return;

                    try{
                        var items = sector.items();
                        if(items != null) total += itemsTotal(items);
                    }catch(e){}
                }));
            }

            scanPlanet(Planets.serpulo);
            scanPlanet(Planets.erekir);

            maxStat("totalCampaignItems", total);
            checkStat("have10mItems", "totalCampaignItems", 10000000);
        }catch(e){
            err("Campaign sector item scan error: " + e);
        }
    }

    // --------------------------------------------------
    // PERIODIC UPDATE
    // Вызывается КАЖДЫЙ кадр, все счётчики — в кадрах.
    // --------------------------------------------------

    // «Упорный»: волны считаются на любой карте, где есть волны и которая не является песочницей.
    // Песочница — карта с бесконечными ресурсами.
    function survivalWaves(){
        return safe(function(){
            var rules = Vars.state.rules;
            return rules.waves === true && !rules.infiniteResources;
        }, false);
    }

    // «Упорный»: сумма прожитых волн по всем картам (каждая новая волна на карте = +1)
    var mapWaveCounted = null;

    function countWaves(){
        if(!campaign() || !survivalWaves()) return;

        var wave = Number(Vars.state.wave);
        if(!isFinite(wave)) return;

        // Первое обращение после загрузки карты только запоминает текущую волну
        if(mapWaveCounted === null){
            mapWaveCounted = wave;
            return;
        }

        if(wave > mapWaveCounted){
            addStat("wavesSurvived", Math.min(wave - mapWaveCounted, 100));
            mapWaveCounted = wave;
            checkAllStats();
        }else if(wave < mapWaveCounted){
            mapWaveCounted = wave;
        }
    }

    var mobileDevice = safe(function(){ return !!Vars.mobile; }, false);
    var skipFrame = false;

    function update(){
        if(!initialized) return;

        // На мобильных устройствах опросы идут в два раза реже (экономия батареи и FPS)
        if(mobileDevice){
            skipFrame = !skipFrame;
            if(skipFrame) return;
        }

        updateTick++;

        if(updateTick >= 30){
            updateTick = 0;
            checkAllStats();
        }

        saveTick++;
        if(saveTick >= 300){
            saveTick = 0;
            flush();
        }

        researchTick++;
        if(researchTick >= 600){
            researchTick = 0;
            updateResearch();
        }

        schematicTick++;
        if(schematicTick >= 1800){
            schematicTick = 0;
            updateSchematics();
        }

        modTick++;
        if(modTick >= 3600){
            modTick = 0;
            updateMods();
        }

        languageTick++;
        if(languageTick >= 300){
            languageTick = 0;
            updateLanguage();
        }

        prodTick++;
        if(prodTick >= 60){
            prodTick = 0;
            if(campaign()) sampleProduction();
        }

        waveTick++;
        if(waveTick >= 60){
            waveTick = 0;

            try{
                countWaves();
            }catch(ignore){}
        }

        neoTick++;
        if(neoTick >= 30){
            neoTick = 0;
            checkNeoplasmWater();
        }

        groundZeroTick++;
        if(groundZeroTick >= 300){
            groundZeroTick = 0;
            updateSectors();
        }

        coreFillTick++;
        if(coreFillTick >= 60){
            coreFillTick = 0;
            updateCoreFill();
            checkAccelerator();
        }

        boostTick++;
        if(boostTick >= 10){
            boostTick = 0;
            checkBoost();
        }

        bossTick++;
        if(bossTick >= 10){
            bossTick = 0;
            trackBosses();
        }

        unitPollTick++;
        if(unitPollTick >= 30){
            unitPollTick = 0;
            pollBuiltUnits();
        }

        pollChat();

        specialTick++;
        if(specialTick >= 120){
            specialTick = 0;
            checkTerrainBoost();
        }

        if(!campaign()) return;

        processSpiralQueue();

        unitTick++;
        if(unitTick >= 120){
            unitTick = 0;
            updateUnits();
            checkHovercraft();
        }

        powerTick++;
        if(powerTick >= 600){
            powerTick = 0;
            updatePowerNetworks();
        }

        productionTick++;
        if(productionTick >= 600){
            productionTick = 0;
            updateProduction();
        }

        sectorTick++;
        if(sectorTick >= 1800){
            sectorTick = 0;
            updateSectors();
            updateItems();
            updateCampaignSectorInfo();
            updateAllBlocksOnPlanet();
        }

        worldTick++;
        if(worldTick >= 3600){
            worldTick = 0;
            updateLoadedBlocks();
        }
    }

    // --------------------------------------------------
    // EVENTS
    // --------------------------------------------------

    function ownerBlockName(bullet){
        try{
            var owner = bullet.owner;
            if(owner != null && owner.block != null) return String(owner.block.name);
        }catch(e){}

        return "";
    }

    function initialize(){
        if(initialized) return;

        try{
            load();
        }catch(error){
            err("Load error: " + error);
            ensureData();
        }

        initialized = true;

        try{
            initializeHandlers();
        }catch(error){
            err("Initialization error: " + error);
        }
    }

    function initializeHandlers(){
        // Пересчитываем прогресс «Робототехника» по новому списку (старое значение могло включать Эрекир)
        try{
            setStat("unitTypesBuilt", serpuloUnitsBuilt());
        }catch(error){
            err("Unit type recount error: " + error);
        }


        on("UnlockEvent", function(e){
            try{
                if(e.content == null) return;

                var name = String(e.content.name);

                if(name == "router") unlock("researchRouter");
                if(name == "micro-processor") unlock("researchLogic");
                if(name == "thorium") unlock("obtainThorium");
                if(name == "titanium") unlock("obtainTitanium");
            }catch(error){
                err("UnlockEvent error: " + error);
            }
        });

        on("UnitDestroyEvent", function(e){
            var unit = e.unit;

            if(unit == null) return;

            var id = String(unit.id);
            var hit = lastHit[id];
            var seen = statusSeen[id];

            if(hit != null && eclipseTaint[id] === true) hit.tainted = true;

            delete lastHit[id];
            delete statusSeen[id];

            // Погиб свой: проверяем «Тебе следовало послушаться»
            if(unit.team == Vars.player.team()){
                if(isLocalUnit(unit) && inDropZone(unit)){
                    unlock("dieExclusion");
                }

                return;
            }

            evaluateKill(unit, hit);
            delete eclipseTaint[id];

            // Перегрузка: мокрый враг умер под действием шока
            if(seen != null){
                var now = Date.now();

                if(now - seen.wet < 4000 && now - seen.shock < 4000){
                    unlock("shockWetEnemy");
                }
            }

            if(isBossUnit(unit)){
                delete trackedBosses[id];
                addStat("bossesDefeated", 1);
                unlock("defeatBoss");
            }

            addStat("unitsDestroyed", 1);
            checkAllStats();
        });

        // Deflection / Against All Odds / Lethal Payload
        // Запоминаем, чем били вражескую единицу (для особых убийств)
        on("UnitDamageEvent", function(e){
            try{
                // Against All Odds: урон по «Затмению» не от «Двойной турели» (или не от пули) портит попытку
                if(e.unit != null && e.unit.type == UnitTypes.eclipse && e.unit.team != Vars.player.team()){
                    var clean = false;

                    if(e.bullet != null){
                        var source = describeBullet(e.bullet);
                        clean = source.block == "duo" && e.bullet.team == Vars.player.team();
                    }

                    if(!clean) eclipseTaint[String(e.unit.id)] = true;
                }
            }catch(ignore){}

            try{
                if(e.unit == null || e.bullet == null) return;
                if(e.unit.team == Vars.player.team()) return;
                if(e.bullet.team != Vars.player.team()) return;

                if(lastHitCount > 3000){
                    lastHit = {};
                    lastHitCount = 0;
                }

                var id = String(e.unit.id);
                if(lastHit[id] == null) lastHitCount++;

                lastHit[id] = describeBullet(e.bullet);
            }catch(error){}
        });

        on("UnitBulletDestroyEvent", function(e){
            try{
                if(e.unit == null || e.bullet == null) return;
                if(e.unit.team == Vars.player.team()) return;

                evaluateKill(e.unit, describeBullet(e.bullet));
            }catch(error){
                err("UnitBulletDestroyEvent: " + error);
            }
        });

        // Vengeance: запоминаем, кто последним бил «Рассеиватель»
        on("BuildDamageEvent", function(e){
            try{
                if(e.build == null || e.build.block != Blocks.scatter) return;

                var source = e.source;
                var hitter = "";

                if(source != null && source.owner != null){
                    try{
                        if(source.owner.type == UnitTypes.flare &&
                            source.team == Vars.player.team()){
                            hitter = "flare";
                        }
                    }catch(ignore){}
                }

                scatterHits[String(e.build.pos())] = hitter;
            }catch(error){}
        });

        /*
         * Валунная логика:
         * Запоминаем исходный блок до разрушения.
         * Счётчик увеличивается только после завершения разрушения.
         */
        on("BlockBuildBeginEvent", function(e){
            if(e.tile == null) return;

            try{
                if(e.team != null && e.team != Vars.player.team()) return;

                var tile = e.tile;
                var original = null;

                if(tile.build != null){
                    original = tile.build.previous;
                }

                if(original == null){
                    original = tile.block();
                }

                if(isBoulderBlock(original)){
                    pendingBoulders[tileKey(tile)] = String(original.name);
                }
            }catch(error){
                err("Boulder begin event: " + error);
            }
        });

        // Запасной подсчёт валунов: валун исчез из клетки (разобран или заменён)
        on("TilePreChangeEvent", function(e){
            var tile = e.tile;

            if(tile == null || !isBoulderBlock(tile.block())) return;
            if(Vars.world.isGenerating() || !Vars.state.isGame()) return;

            var key = tileKey(tile);

            Timer.schedule(run(function(){
                try{
                    var stamp = boulderCounted[key];

                    if(stamp != null && Date.now() - stamp < 10000) return;
                    if(isBoulderBlock(tile.block())) return;

                    var current = String(tile.block().name);
                    if(/^build\d+$/.test(current)) return;

                    boulderCounted[key] = Date.now();
                    addStat("bouldersDeconstructed", 1);
                    checkAllStats();

                    log("Boulder removed (fallback)");
                }catch(error){}
            }), 1.5);
        });

        on("BlockBuildEndEvent", function(e){
            // Валуны: считаем и разборку, и замену валуна постройкой
            try{
                if(e.tile != null && (e.team == null || e.team == Vars.player.team())){
                    var key = tileKey(e.tile);
                    var boulderName = pendingBoulders[key];

                    // Мгновенная разборка: событие приходит без Begin
                    if(boulderName == null && e.breaking){
                        var current = e.tile.block();

                        if(isBoulderBlock(current)){
                            boulderName = String(current.name);
                        }else if(e.tile.build != null && isBoulderBlock(e.tile.build.previous)){
                            boulderName = String(e.tile.build.previous.name);
                        }
                    }

                    if(boulderName != null){
                        delete pendingBoulders[key];
                        boulderCounted[key] = Date.now();

                        addStat("bouldersDeconstructed", 1);
                        checkAllStats();

                        log("Boulder removed: " + boulderName);
                    }
                }
            }catch(error){
                err("Boulder end event: " + error);
            }

            if(!campaign()) return;

            try{
                if(e.tile == null) return;

                if(e.breaking) return;

                var byPlayer = e.unit != null ? isLocalUnit(e.unit) :
                    (e.team != null && e.team == Vars.player.team());

                if(!byPlayer) return;
                if(e.tile.build == null) return;

                var block = e.tile.build.block;

                placedBlockThisMap = true;
                noBuildWaves = 0;

                addStat("blocksBuilt", 1);
                recordBlock(block);
                recordMapBlock(block);

                if(block == Blocks.router){
                    checkRouterNeighbors(e.tile);
                }

                if(block == Blocks.groundFactory) unlock("buildGroundFactory");
                var builtName = String(block.name);

                if(builtName == "mend-projector" || builtName == "mender" || builtName == "regen-projector"){
                    unlock("buildMendProjector");
                }

                if(builtName == "overdrive-projector" || builtName == "overdrive-dome"){
                    unlock("buildOverdriveProjector");
                }

                if(block == Blocks.waterExtractor){
                    try{
                        if(e.tile.floor().isLiquid) unlock("buildWexWater");
                    }catch(ignore){}
                }

                if(hasTerrainBoost(e.tile.build)){
                    unlock("terrainBoost");
                }

                checkSpecialBlocks();

                if(isConveyor(block)){
                    queueSpiralCheck(e.tile);
                }

                if(isTransport(block)){
                    checkDistribution();
                }

                checkAllStats();
            }catch(error){
                err("BlockBuildEndEvent: " + error);
            }
        });

        on("BlockDestroyEvent", function(e){
            if(e.tile == null) return;

            var block = e.tile.block();
            var team = e.tile.team();

            // Месть: «Рассеиватель» уничтожен «Вспышкой»
            try{
                if(block == Blocks.scatter){
                    var pos = String(e.tile.pos());
                    var byFlare = scatterHits[pos] == "flare";
                    delete scatterHits[pos];

                    // запасной вариант: рядом сражается вспышка игрока
                    if(!byFlare && team != Vars.player.team()){
                        var wx = e.tile.worldx();
                        var wy = e.tile.worldy();

                        Groups.unit.each(cons(function(unit){
                            if(unit.team == Vars.player.team() && unit.type == UnitTypes.flare &&
                                unit.within(wx, wy, 112)){
                                byFlare = true;
                            }
                        }));
                    }

                    if(byFlare && team != Vars.player.team()) unlock("destroyScatterFlare");
                }
            }catch(ignore){}

            // Заражение: неоплазменный реактор разрушен, накопив неоплазму
            try{
                if(block != null && String(block.name) == "neoplasia-reactor"){
                    var reactor = e.tile.build;

                    if(reactor != null && Number(reactor.heat) >= 0.9){
                        unlock("neoplasiaExplosion");
                    }
                }
            }catch(ignore){}

            if(team == Vars.player.team()) return;

            addStat("blocksDestroyed", 1);
            checkAllStats();
        });

        on("UnitCreateEvent", function(e){
            try{
                if(e.unit != null) countBuiltUnit(e.unit);
            }catch(error){
                err("UnitCreateEvent: " + error);
            }
        });

        on("SaveLoadEvent", function(e){
            unitBaselineWait = 120;
            mapWaveCounted = null;

            if(!campaign()) return;

            Timer.schedule(run(function(){
                try{
                    Groups.unit.each(cons(function(unit){
                        if(unit.team != Vars.player.team()) return;

                        recordUnit(unit);

                        if(t5Units.indexOf(String(unit.type.name)) >= 0){
                            unlock("buildT5");
                        }
                    }));

                    setStat("unitTypesBuilt", serpuloUnitsBuilt());
                    checkAllStats();

                    updateLoadedBlocks();
                }catch(error){
                    err("SaveLoad scan: " + error);
                }
            }), 1);
        });

        // Новая карта: сбрасываем счётчики «без построек»
        on("WorldLoadEvent", function(e){
            unitBaselineWait = 120;
            eclipseTaint = {};
            trackedBosses = {};
            lastHit = {};
            lastHitCount = 0;
            placedBlockThisMap = false;
            noBuildWaves = 0;
            lastWaveSeen = 0;
            mapWaveCounted = null;
            scatterHits = {};

            // Head Start: после запуска с настроенной загрузкой в ядре >= 10 000 предметов
            if(launchedWithLoadout){
                launchedWithLoadout = false;

                Timer.schedule(run(function(){
                    try{
                        if(!campaign()) return;

                        var total = 0;

                        Vars.state.rules.defaultTeam.cores().each(cons(function(core){
                            total += itemsTotal(core.items);
                        }));

                        if(total >= 10000) unlock("drop10kitems");
                    }catch(error){
                        err("Loadout items check: " + error);
                    }
                }), 2);
            }
        });

        on("SectorLaunchEvent", function(e){
            countLaunch();

        });

        on("LaunchItemEvent", function(e){
            if(!campaign()) return;

            try{
                var amount = 0;

                if(e.stack != null) amount = num(e.stack.amount);
                else amount = num(e.amount);

                addStat("itemsLaunched", amount);
                unlock("launchItemPad");
                checkAllStats();
            }catch(error){}
        });

        on("WaveEvent", function(e){
            if(!campaign()) return;

            try{
                var wave = Number(Vars.state.wave);

                countWaves();

                // Lone Guardian: 10 волн без единой постройки
                if(wave > lastWaveSeen){
                    lastWaveSeen = wave;

                    if(!placedBlockThisMap){
                        noBuildWaves++;
                        if(noBuildWaves >= 10) unlock("survive10WavesNoBlocks");
                    }
                }

                checkAllStats();
            }catch(error){}
        });

        on("SectorCaptureEvent", function(e){
            try{
                if(e.sector == null) return;


                updateSectors();

                var presetName = "";

                try{
                    if(e.sector.preset != null) presetName = String(e.sector.preset.name);
                }catch(ignore){}

                if(e.sector.planet == Planets.erekir && presetName == "origin"){
                    unlock("completeErekir");
                }

                if(e.sector.planet == Planets.serpulo && presetName == "planetaryTerminal"){
                    unlock("completeSerpulo");
                }

                // Победа в режиме атаки
                if(Vars.state.rules.attackMode){
                    countAttackWin();
                }
            }catch(error){
                err("SectorCaptureEvent: " + error);
            }
        });

        on("SchematicCreateEvent", function(e){
            Timer.schedule(run(function(){
                updateSchematics();
            }), 0.1);
        });

        on("MapMakeEvent", function(e){
            addStat("mapsMade", 1);
            checkAllStats();
        });

        on("MapPublishEvent", function(e){
            addStat("mapsPublished", 1);
            checkAllStats();
            unlock("publishMap");
        });

        /*
         * Сетевые достижения:
         * - Crowd: максимум игроков на СВОЁМ сервере.
         * - Full Experience: вход на удалённый сервер.
         */
        on("PlayerJoin", function(e){
            try{
                if(safe(function(){ return Vars.net.server(); }, false)){
                    maxStat("maxPlayersServer", Number(Groups.player.size()));
                    checkAllStats();
                }
            }catch(error){
                err("PlayerJoin event: " + error);
            }
        });

        on("ClientServerConnectEvent", function(e){
            try{
                unlock("fullExperience");
            }catch(error){}
        });

        /*
         * Победы в PvP считаются через WinEvent.
         * Победы в атаке — через SectorCaptureEvent (кампания) или здесь (кастомные игры).
         */
        // Чемпион: победа в PvP засчитывается, только если выиграла ВАША команда
        on("GameOverEvent", function(e){
            if(Vars.state == null || Vars.state.rules == null) return;
            if(e.winner == null || e.winner != Vars.player.team()) return;
            if(sandboxBlocked()) return;

            if(Vars.state.rules.pvp){
                countPvpWin();
            }

            // Победа в режиме атаки на любой карте (в том числе чужой или с изменёнными правилами)
            if(Vars.state.rules.attackMode && !Vars.state.rules.pvp){
                countAttackWin();
            }
        });

        on("WinEvent", function(e){
            try{
                if(Vars.state == null || Vars.state.rules == null) return;

                // Если GameOverEvent есть в игре, PvP считается там (там известна команда-победитель)
                var hasGameOver = safe(function(){
                    return Packages.mindustry.game.EventType.GameOverEvent != null;
                }, false);

                if(Vars.state.rules.pvp && !hasGameOver && !sandboxBlocked()){
                    countPvpWin();
                }

                // Если GameOverEvent есть в игре, победы в атаке считаются там (известна команда-победитель)
                if(Vars.state.rules.attackMode && !Vars.state.rules.pvp && !hasGameOver){
                    countAttackWin();
                }
            }catch(error){
                err("WinEvent: " + error);
            }
        });

        // Vanilla achievement triggers.
        trigger("openConsole", "openConsole", false);
        trigger("openWiki", "openWiki", false);
        trigger("enablePixelation", "enablePixelation", false);

        trigger("unitCommandAttack", "issueAttackCommand", true);
        trigger("impactPower", "powerupImpactReactor", true);
        trigger("flameAmmo", "useFlameAmmo", true);
        trigger("turretCool", "coolTurret", true);
        trigger("suicideBomb", "suicideBomb", true);
        trigger("blastGenerator", "blastGenerator", true);
        trigger("forceProjectorBreak", "breakForceProjector", true);
        trigger("neoplasmReact", "neoplasmWater", true);
        trigger("shockwaveTowerUse", "shockwaveTowerUse", true);
        trigger("exclusionDeath", "dieExclusion", true);

        trigger("thoriumReactorOverheat", "overheatReactor", true, function(){
            addStat("reactorsOverheated", 1);
            checkAllStats();
        });
        trigger("shock", "shockWetEnemy", true);
        trigger("blastFreeze", "blastFrozenUnit", true);

        on("UnitDrownEvent", function(e){
            if(!campaign()) return;

            try{
                if(e.unit != null && !isLocalUnit(e.unit)) return;
            }catch(ignore){}

            unlock("drown");
        });

        on("UnitControlEvent", function(e){
            if(!campaign()) return;

            try{
                if(e.unit == null) return;

                // Только действия локального игрока
                if(e.player != null && e.player != Vars.player) return;

                var controlled = e.unit;

                if(controlled instanceof Packages.mindustry.gen.BlockUnitc){
                    var building = controlled.tile();

                    if(building != null && building.block == Blocks.router){
                        unlock("becomeRouter");
                    }

                    if(building != null &&
                        building.block instanceof Packages.mindustry.world.blocks.defense.turrets.Turret){
                        unlock("controlTurret");
                    }
                }
            }catch(error){}
        });

        on("GeneratorPressureExplodeEvent", function(e){
            if(campaign()) unlock("neoplasiaExplosion");
        });

        on("PayloadDropEvent", function(e){
            if(!campaign()) return;

            try{
                var carrier = e.carrier != null ? e.carrier : e.unit;

                if(carrier == null || carrier.team != Vars.player.team()) return;

                var core = Vars.state.teams.closestEnemyCore(carrier.x, carrier.y, Vars.player.team());

                if(core != null &&
                    carrier.within(core, Vars.state.rules.enemyCoreBuildRadius + 40)){
                    unlock("dropUnitsCoreZone");
                }
            }catch(error){}
        });

        // Airlift: «Окт» подбирает единицу 5 уровня
        on("PickupEvent", function(e){
            if(!campaign()) return;

            try{
                if(e.carrier == null || e.unit == null) return;
                if(e.carrier.team != Vars.player.team()) return;
                if(e.carrier.type != UnitTypes.oct) return;

                if(t5Units.indexOf(String(e.unit.type.name)) >= 0){
                    unlock("pickupT5");
                }
            }catch(error){}
        });

        on("SectorLaunchLoadoutEvent", function(e){
            try{
                if(e.sector != null && e.sector.planet == Planets.serpulo){
                    if(e.loadout != null && !Vars.schematics.isDefaultLoadout(e.loadout)){
                        unlock("launchCoreSchematic");
                    }
                }

                launchedWithLoadout = true;
                countLaunch();
            }catch(error){}
        });

        // :alphachan: — достаточно, чтобы игрок написал и отправил сообщение
        on("ClientChatEvent", function(e){
            var message = String(e.message || "");

            sampleChat("ClientChatEvent", message);

            if(hasAlphachan(message)){
                unlock("useAnimdustryEmoji");
            }
        });

        on("PlayerChatEvent", function(e){
            if(e.player != null && e.player != Vars.player) return;

            var message = String(e.message || "");

            sampleChat("PlayerChatEvent", message);

            if(hasAlphachan(message)){
                unlock("useAnimdustryEmoji");
            }
        });

        // Сохранение при выходе из игры
        on("DisposeEvent", function(e){
            flush();
        });

        // Мод установлен — это уже модификация игры
        unlock("installMod");

        // Initial checks.
        updateResearch();
        updateSchematics();
        updateMods();
        updateLanguage();
        snapshotUnits();

        if(campaign()){
            updateLoadedBlocks();
            updateUnits();
            checkHovercraft();
            checkTerrainBoost();
        }

        log("Local achievement conditions initialized");
    }

    // --------------------------------------------------
    // CODE REGISTRY (для проверки в консоли)
    // event:X — событие игры, trigger:X — триггер игры, poll — проверка в цикле, init — при старте
    // --------------------------------------------------

    var codeMap = {
        researchRouter: ["event:UnlockEvent", "poll"],
        researchLogic: ["event:UnlockEvent", "poll"],
        obtainTitanium: ["event:UnlockEvent", "poll"],
        obtainThorium: ["event:UnlockEvent", "poll"],
        issueAttackCommand: ["trigger:unitCommandAttack"],
        coolTurret: ["trigger:turretCool"],
        defeatBoss: ["event:UnitDestroyEvent", "poll"],
        place10kBlocks: ["event:BlockBuildEndEvent"],
        kill1kEnemies: ["event:UnitDestroyEvent"],
        kill100kEnemies: ["event:UnitDestroyEvent"],
        break100Boulders: ["event:BlockBuildBeginEvent", "event:BlockBuildEndEvent", "event:TilePreChangeEvent"],
        break10000Boulders: ["event:BlockBuildBeginEvent", "event:BlockBuildEndEvent", "event:TilePreChangeEvent"],
        produce5kMin: ["poll"],
        produce50kMin: ["poll"],
        defeatAttack5Waves: ["event:SectorCaptureEvent", "event:GameOverEvent"],
        buildMendProjector: ["event:BlockBuildEndEvent", "poll"],
        buildGroundFactory: ["event:BlockBuildEndEvent", "poll"],
        buildOverdriveProjector: ["event:BlockBuildEndEvent", "poll"],
        buildMeltdownSpectre: ["event:BlockBuildEndEvent", "poll"],
        buildWexWater: ["event:BlockBuildEndEvent"],
        terrainBoost: ["event:BlockBuildEndEvent", "poll"],
        drop10kitems: ["event:SectorLaunchLoadoutEvent", "event:WorldLoadEvent"],
        useAccelerator: ["poll"],
        shockWetEnemy: ["trigger:shock", "event:UnitDestroyEvent", "poll"],
        destroy1kBlocks: ["event:BlockDestroyEvent"],
        useFlameAmmo: ["trigger:flameAmmo"],
        controlTurret: ["event:UnitControlEvent"],
        becomeRouter: ["event:UnitControlEvent"],
        build1000Units: ["event:UnitCreateEvent", "poll"],
        buildT5: ["event:UnitCreateEvent", "poll"],
        buildAllUnits: ["event:UnitCreateEvent", "poll"],
        active10Polys: ["poll"],
        active100Units: ["poll"],
        hovercraft: ["poll"],
        boostUnit: ["poll"],
        launchItemPad: ["event:LaunchItemEvent"],
        launch100kItems: ["event:LaunchItemEvent"],
        control10Sectors: ["poll"],
        captureAllSectors: ["poll"],
        enablePixelation: ["trigger:enablePixelation"],
        launch30Times: ["event:SectorLaunchEvent", "event:SectorLaunchLoadoutEvent"],
        store1milPower: ["poll"],
        negative10kPower: ["poll"],
        positive100kPower: ["poll"],
        installMod: ["init"],
        powerupImpactReactor: ["trigger:impactPower"],
        win10Attack: ["event:SectorCaptureEvent", "event:GameOverEvent", "event:WinEvent"],
        win10PvP: ["event:GameOverEvent", "event:WinEvent"],
        survive10WavesNoBlocks: ["event:WaveEvent"],
        survive100Waves: ["event:WaveEvent", "poll"],
        fullExperience: ["event:ClientServerConnectEvent"],
        hostServer10: ["event:PlayerJoin"],
        suicideBomb: ["trigger:suicideBomb"],
        create20Schematics: ["event:SchematicCreateEvent", "poll"],
        create500Schematics: ["event:SchematicCreateEvent", "poll"],
        launchCoreSchematic: ["event:SectorLaunchLoadoutEvent"],
        killEnemyPhaseWall: ["event:UnitDamageEvent", "event:UnitBulletDestroyEvent", "event:UnitDestroyEvent"],
        killEclipseDuo: ["event:UnitDamageEvent", "event:UnitBulletDestroyEvent", "event:UnitDestroyEvent"],
        killMassDriver: ["event:UnitDamageEvent", "event:UnitBulletDestroyEvent", "event:UnitDestroyEvent"],
        breakForceProjector: ["trigger:forceProjectorBreak"],
        fillCoreAllCampaign: ["poll"],
        completeSerpulo: ["event:SectorCaptureEvent"],
        completeErekir: ["event:SectorCaptureEvent"],
        openWiki: ["trigger:openWiki"],
        openConsole: ["trigger:openConsole"],
        researchAll: ["poll"],
        blastFrozenUnit: ["trigger:blastFreeze"],
        allTransportOneMap: ["event:BlockBuildEndEvent", "poll"],
        allBlocksSerpulo: ["poll"],
        allBlocksErekir: ["poll"],
        destroyScatterFlare: ["event:BuildDamageEvent", "event:BlockDestroyEvent"],
        neoplasmWater: ["trigger:neoplasmReact", "poll"],
        dropUnitsCoreZone: ["event:PayloadDropEvent"],
        pickupT5: ["event:PickupEvent"],
        have10mItems: ["poll"],
        shockwaveTowerUse: ["trigger:shockwaveTowerUse"],
        make10maps: ["event:MapMakeEvent"],
        neoplasiaExplosion: ["event:GeneratorPressureExplodeEvent", "event:BlockDestroyEvent"],
        chainRouters: ["event:BlockBuildEndEvent"],
        dieExclusion: ["trigger:exclusionDeath", "event:UnitDestroyEvent"],
        overheatReactor: ["trigger:thoriumReactorOverheat"],
        drown: ["event:UnitDrownEvent"],
        circleConveyor: ["event:BlockBuildEndEvent", "poll"],
        blastGenerator: ["trigger:blastGenerator"],
        routerLanguage: ["poll"],
        useAnimdustryEmoji: ["event:ClientChatEvent", "event:PlayerChatEvent", "poll"],
        downloadMapWorkshop: ["steam"],
        publishMap: ["steam"]
    };

    // Возвращает {code: bool, ok: bool, text: string} для проверки в консоли
    function describe(id){
        var entry = codeMap[String(id)];

        if(entry == null){
            return {code: false, ok: false, text: "КОДА НЕТ"};
        }

        var parts = [];
        var ok = true;
        var anyWorks = false;
        var E = Packages.mindustry.game.EventType;

        for(var i = 0; i < entry.length; i++){
            var dep = entry[i];

            if(dep == "poll" || dep == "init"){
                parts.push(dep == "poll" ? "проверка в цикле ✔" : "при старте ✔");
                anyWorks = true;
                continue;
            }

            if(dep == "steam"){
                var steam = safe(function(){ return !!Vars.steam; }, false);
                parts.push(steam ? "Steam-сборка: код не нужен ✔" : "только для Steam-сборки ✘");
                if(!steam) ok = false;
                continue;
            }

            var colon = dep.indexOf(":");
            var kind = dep.substring(0, colon);
            var name = dep.substring(colon + 1);
            var exists = safe(function(){
                return kind == "event" ? E[name] != null : Trigger[name] != null;
            }, false);
            var isRegistered = registered[dep] === true;

            if(!exists){
                parts.push((kind == "event" ? "событие " : "триггер ") + name + " ✘ нет в этой версии игры");
            }else if(!isRegistered){
                parts.push((kind == "event" ? "событие " : "триггер ") + name + " ✘ не подключено");
            }else{
                parts.push((kind == "event" ? "событие " : "триггер ") + name + " ✔");
            }

            // достижение рабочее, если подключён хотя бы один способ получения
            if(exists && isRegistered) anyWorks = true;
        }

        return {code: true, ok: anyWorks && ok, text: parts.join("; ")};
    }

    // Глубокая проверка: пробует реально вызвать API игры, которое использует мод
    function selfTest(){
        var results = [];

        function probe(name, fn){
            try{
                var value = fn();
                results.push({name: name, ok: true, text: String(value)});
            }catch(error){
                results.push({name: name, ok: false, text: String(error)});
            }
        }

        function need(value, label){
            if(value == null || value === undefined) throw new Error(label + " == null");
            return value;
        }

        probe("игрок: юнит и взлёт (canBoost/elevation)", function(){
            var u = need(Vars.player.unit(), "unit");
            return u.type.name + " canBoost=" + u.type.canBoost + " elevation=" + u.elevation;
        });
        probe("Groups.build / unit / puddle", function(){
            return Groups.build.size() + " / " + Groups.unit.size() + " / " + Groups.puddle.size();
        });
        probe("дерево исследований Серпуло (блоков)", function(){
            return planetBlocks(Planets.serpulo).length;
        });
        probe("дерево исследований Эрекир (блоков)", function(){
            return planetBlocks(Planets.erekir).length;
        });
        probe("TechTree.all", function(){
            return Packages.mindustry.content.TechTree.all.size;
        });
        probe("типы единиц (content.units)", function(){
            return unitTypesTarget();
        });
        probe("блоки/единицы: scatter, duo, eclipse, flare, oct", function(){
            need(Blocks.scatter, "scatter"); need(Blocks.duo, "duo");
            need(UnitTypes.eclipse, "eclipse"); need(UnitTypes.flare, "flare"); need(UnitTypes.oct, "oct");
            return "ok";
        });
        probe("статусы wet / shocked / boss", function(){
            need(StatusEffects.wet, "wet"); need(StatusEffects.shocked, "shocked"); need(StatusEffects.boss, "boss");
            return "ok";
        });
        probe("жидкости neoplasm / water", function(){
            need(Liquids.neoplasm, "neoplasm"); need(Liquids.water, "water");
            return "ok";
        });
        probe("предметы Серпуло (content.item)", function(){
            var missing = [];
            for(var i = 0; i < serpuloItemNames.length; i++){
                if(Vars.content.item(serpuloItemNames[i]) == null) missing.push(serpuloItemNames[i]);
            }
            if(missing.length > 0) throw new Error("нет: " + missing.join(","));
            return serpuloItemNames.length + " шт.";
        });
        probe("ядра команды (team.cores)", function(){
            return Vars.player.team().cores().size;
        });
        probe("точки появления врагов / радиус зоны высадки", function(){
            return Vars.spawner.getSpawns().size + " / " + Vars.state.rules.dropZoneRadius;
        });
        probe("MassDriverBolt, Prop, Sounds.rockBreak", function(){
            need(Packages.mindustry.entities.bullet.MassDriverBolt, "MassDriverBolt");
            need(Packages.mindustry.world.blocks.environment.Prop, "Prop");
            need(Sounds.rockBreak, "rockBreak");
            return "ok";
        });
        probe("валуны в контенте (блоки с 'boulder')", function(){
            var count = 0;
            Vars.content.blocks().each(cons(function(b){
                if(String(b.name).indexOf("boulder") >= 0) count++;
            }));
            if(count == 0) throw new Error("валунов нет");
            return count;
        });
        probe("секторы: planetaryTerminal / origin", function(){
            var found = {};
            Vars.content.sectors().each(cons(function(p){ found[String(p.name)] = true; }));
            if(!found.planetaryTerminal) throw new Error("нет planetaryTerminal");
            if(!found.origin) throw new Error("нет origin");
            return "ok (" + Vars.content.sectors().size + " секторов)";
        });
        probe("Vars.schematics.isDefaultLoadout / all", function(){
            return typeof Vars.schematics.isDefaultLoadout + " / " + Vars.schematics.all().size;
        });
        probe("Vars.mods.list", function(){
            return Vars.mods.list().size;
        });
        probe("чат: поле ввода (chatfield)", function(){
            findChatInternals();
            return need(chatField, "chatfield") ? "найдено" : "нет";
        });
        probe("чат: список сообщений (messages)", function(){
            findChatInternals();
            return need(chatMessages, "messages") ? "найдено" : "нет";
        });
        probe("глиф смайла alphachan", function(){
            var glyph = String(Packages.mindustry.ui.Fonts.getUnicodeStr("alphachan"));
            if(glyph.length == 0) throw new Error("пустая строка");
            return "код " + glyph.charCodeAt(0);
        });
        probe("клавиша Enter (KeyCode)", function(){
            return need(Packages.arc.input.KeyCode.enter, "enter");
        });
        probe("окно паузы Vars.ui.paused", function(){
            return need(Vars.ui.paused, "paused") ? "есть" : "нет";
        });
        probe("файл данных (папка данных игры)", function(){
            return need(DATA_FILE, "DATA_FILE").path();
        });

        return results;
    }

    // Отчёт о том, какие события реально срабатывали в этой сессии, и текущие счётчики
    function runtimeReport(){
        var fired = [];
        var silent = [];

        for(var key in registered){
            if(!registered.hasOwnProperty(key)) continue;

            var count = fireCount[key] || 0;
            if(count > 0) fired.push(key + "=" + count);
            else silent.push(key);
        }

        log("--- Отчёт сессии: сработавшие события/триггеры: " + (fired.join(", ") || "нет"));
        log("--- Отчёт сессии: ещё НЕ срабатывали: " + (silent.join(", ") || "нет"));
        log("--- Песочница: опция=" + sandboxAllowed() + ", сейчас песочница=" + inSandbox() + ", блокировка=" + sandboxBlocked());

        try{
            log("--- Счётчики: " + JSON.stringify(data.stats));
        }catch(ignore){}

        try{
            var locked = [];
            var contents = techContents();

            for(var ci = 0; ci < contents.length; ci++){
                try{
                    if(!contents[ci].unlocked()) locked.push(String(contents[ci].name));
                }catch(ignore){}
            }

            log("--- Исследователь: всего в деревьях " + contents.length + ", не изучено " + locked.length +
                (locked.length > 0 ? ": " + locked.slice(0, 30).join(", ") : ""));
            log("--- Сюжетные сектора Серпуло, не захваченные: " + (missingStorySectors.join(", ") || "нет"));
        }catch(ignore){}

        try{
            var planets = [[Planets.serpulo, "Серпуло"], [Planets.erekir, "Эрекир"]];

            for(var pi = 0; pi < planets.length; pi++){
                var required = planetBlocks(planets[pi][0]);
                var missing = [];

                for(var ri = 0; ri < required.length; ri++){
                    if(data.blocksBuilt.indexOf(required[ri]) < 0) missing.push(required[ri]);
                }

                log("--- Мастерство " + planets[pi][1] + ": нужно " + required.length + ", построено " +
                    (required.length - missing.length) + ", не хватает: " + (missing.slice(0, 30).join(", ") || "ничего"));
            }
        }catch(ignore){}
    }

    // Состояние защиты песочницы (для окна достижений)
    function sandboxStatus(){
        return {sandbox: inSandbox(), allowed: sandboxAllowed(), blocked: sandboxBlocked()};
    }

    return {
        sandboxStatus: sandboxStatus,
        options: options,
        selfTest: selfTest,
        runtimeReport: runtimeReport,
        describe: describe,
        init: initialize,
        update: update,
        unlock: unlock,
        reset: reset,
        flush: flush,
        isDone: isDone,
        stat: stat,
        addStat: addStat,
        maxStat: maxStat,
        setStat: setStat,
        progress: progress,
        hasCondition: hasCondition,
        data: function(){
            return data;
        }
    };

})();

module.exports = Conditions;
