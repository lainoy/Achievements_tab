Log.info("[AchievementsTab] MAIN ENTRY");
var Conditions = require("achievement-conditions");

// Команда консоли (F8): Achivevements.sandbox = true / false
// По умолчанию всегда false. Разрешает получение достижений на картах-песочницах.
var Achivevements = Conditions.options;
var Achievements = Conditions.options;

var consoleExposed = false;

// Консоль (F8) работает в общей области видимости скриптов, а переменные main.js могут в неё не попадать.
// Поэтому записываем объект прямо в эту область.
function exposeConsoleGlobals(){
    if(consoleExposed) return;

    var names = ["Achivevements", "Achievements"];
    var scope = null;

    try{
        scope = Vars.mods.scripts.scope;
    }catch(error){}

    if(scope == null || typeof scope != "object"){
        try{
            scope = Packages.arc.util.Reflect.get(Vars.mods.scripts, "scope");
        }catch(error){}
    }

    if(scope == null){
        Log.err("[AchievementsTab] Console scope not found, Achivevements.sandbox is unavailable");
        return;
    }

    var done = 0;

    for(var i = 0; i < names.length; i++){
        var ok = false;

        // 1) Scriptable.put
        try{
            scope.put(names[i], scope, Conditions.options);
            ok = true;
        }catch(error){}

        // 2) ScriptableObject.putProperty (разные сборки Rhino)
        if(!ok){
            var holders = ["rhino", "org.mozilla.javascript"];

            for(var h = 0; h < holders.length && !ok; h++){
                try{
                    var holder = Packages;
                    var parts = (holders[h] + ".ScriptableObject").split(".");

                    for(var k = 0; k < parts.length; k++) holder = holder[parts[k]];

                    holder.putProperty(scope, names[i], Conditions.options);
                    ok = true;
                }catch(error){}
            }
        }

        if(ok) done++;
    }

    consoleExposed = done == names.length;

    if(consoleExposed){
        Log.info("[AchievementsTab] Console command available: Achivevements.sandbox = true / false");
    }else{
        Log.err("[AchievementsTab] Could not expose console command (" + done + "/" + names.length + ")");
    }
}

try{
    exposeConsoleGlobals();
}catch(error){
    Log.err("[AchievementsTab] Console expose error: " + error);
}
Log.info("[AchievementsTab] REQUIRE PASSED");
/*
 * Achievements Tab
 * Mindustry v8.160.7
 * Achievement tracker
 */

Log.info("[AchievementsTab] MAIN.JS LOADED");

var MOD = "achievements-tab";

var T = {
    title: "Достижения",
    all: "Все",
    done: "Выполнено",
    prog: "В процессе",
    todo: "Невыполнено",
    old: "Старые",
    serpulo: "Серпуло",
    erekir: "Эрекир",
    search: "Поиск...",
    empty: "Достижения не найдены"
};

// --------------------------------------------------
// LANGUAGE (русский для русской игры, иначе английский)
// --------------------------------------------------

var LANG_TEXT = {
    ru: {
        T: {
            title: "Достижения", all: "Все", done: "Выполнено", prog: "В процессе",
            todo: "Невыполнено", old: "Старые", serpulo: "Серпуло", erekir: "Эрекир",
            search: "Поиск...", empty: "Достижения не найдены"
        },
        hiddenName: "Скрытое достижение",
        hiddenDesc: "Выполните достижение что бы увидеть как его получить",
        counter: "Выполнено: ",
        unlocked: "Достижение выполнено: ",
        missingId: "ID не найден в игре: ",
        sandboxOption: "Выполнение достижений в режиме песочницы",
        numbersOption: "Показывать нумерацию достижений",
        steamOption: "Отображать Steam-достижения",
        steam: "Данное достижение было созданно для Steam Build , ваша версия не может позволить выполнить это достижение",
        numbersAlphaOption: "Прозрачность нумерации",
        unlockIconOption: "Показывать иконку достижения при получении",
        resetButton: "Сбросить все достижения",
        resetTitle: "Сбросить все достижения",
        resetText: "Весь прогресс достижений будет безвозвратно удалён.\nПродолжить?",
        resetDone: "Все достижения сброшены"
    },
    en: {
        T: {
            title: "Achievements", all: "All", done: "Completed", prog: "In progress",
            todo: "Not completed", old: "Old", serpulo: "Serpulo", erekir: "Erekir",
            search: "Search...", empty: "No achievements found"
        },
        hiddenName: "Hidden achievement",
        hiddenDesc: "Complete the achievement to see how to obtain it",
        counter: "Completed: ",
        unlocked: "Achievement unlocked: ",
        missingId: "ID not found in game: ",
        sandboxOption: "Earn achievements in sandbox mode",
        numbersOption: "Show achievement numbers",
        steamOption: "Show Steam-only achievements",
        steam: "This achievement was created for the Steam build. Your version cannot complete it.",
        numbersAlphaOption: "Numbers opacity",
        unlockIconOption: "Show achievement icon when unlocked",
        resetButton: "Reset all achievements",
        resetTitle: "Reset all achievements",
        resetText: "All achievement progress will be permanently deleted.\nContinue?",
        resetDone: "All achievements have been reset"
    }
};


// Дополнительные языки
LANG_TEXT.fr = {"T": {"title": "Succès", "all": "Tous", "done": "Terminés", "prog": "En cours", "todo": "Non terminés", "old": "Anciens", "serpulo": "Serpulo", "erekir": "Erekir", "search": "Rechercher...", "empty": "Aucun succès trouvé"}, "hiddenName": "Succès caché", "hiddenDesc": "Accomplissez ce succès pour voir comment l'obtenir", "counter": "Terminés : ", "unlocked": "Succès débloqué : ", "missingId": "ID introuvable dans le jeu : ", "sandboxOption": "Obtenir des succès en mode bac à sable", "numbersOption": "Afficher la numérotation des succès", "steamOption": "Afficher les succès réservés à Steam", "steam": "Ce succès a été créé pour la version Steam. Votre version ne peut pas l'accomplir.", "numbersAlphaOption": "Opacité de la numérotation", "unlockIconOption": "Afficher l'icône du succès lors du déblocage", "resetButton": "Réinitialiser tous les succès", "resetTitle": "Réinitialiser tous les succès", "resetText": "Toute la progression des succès sera supprimée définitivement.\nContinuer ?", "resetDone": "Tous les succès ont été réinitialisés"};
LANG_TEXT.es = {"T": {"title": "Logros", "all": "Todos", "done": "Completados", "prog": "En progreso", "todo": "Sin completar", "old": "Antiguos", "serpulo": "Serpulo", "erekir": "Erekir", "search": "Buscar...", "empty": "No se encontraron logros"}, "hiddenName": "Logro oculto", "hiddenDesc": "Completa el logro para ver cómo conseguirlo", "counter": "Completados: ", "unlocked": "Logro desbloqueado: ", "missingId": "ID no encontrado en el juego: ", "sandboxOption": "Obtener logros en modo sandbox", "numbersOption": "Mostrar numeración de logros", "steamOption": "Mostrar logros exclusivos de Steam", "steam": "Este logro se creó para la versión de Steam. Tu versión no puede completarlo.", "numbersAlphaOption": "Opacidad de la numeración", "unlockIconOption": "Mostrar el icono del logro al desbloquearlo", "resetButton": "Restablecer todos los logros", "resetTitle": "Restablecer todos los logros", "resetText": "Todo el progreso de logros se eliminará de forma permanente.\n¿Continuar?", "resetDone": "Todos los logros se han restablecido"};
LANG_TEXT.zh = {"T": {"title": "成就", "all": "全部", "done": "已完成", "prog": "进行中", "todo": "未完成", "old": "旧版", "serpulo": "Serpulo", "erekir": "Erekir", "search": "搜索...", "empty": "未找到成就"}, "hiddenName": "隐藏成就", "hiddenDesc": "完成该成就即可查看获取方式", "counter": "已完成：", "unlocked": "解锁成就：", "missingId": "游戏中未找到ID：", "sandboxOption": "在沙盒模式中获得成就", "numbersOption": "显示成就编号", "steamOption": "显示Steam专属成就", "steam": "该成就是为Steam版本设计的，你的版本无法完成。", "numbersAlphaOption": "编号不透明度", "unlockIconOption": "解锁时显示成就图标", "resetButton": "重置所有成就", "resetTitle": "重置所有成就", "resetText": "所有成就进度将被永久删除。\n是否继续？", "resetDone": "所有成就已重置"};

// Язык «router»: каждый символ текста заменяется значком маршрутизатора
var routerGlyph = "";

function routerize(text){
    if(routerGlyph.length == 0){
        try{
            routerGlyph = String(Packages.mindustry.ui.Fonts.getUnicodeStr("router"));
        }catch(error){}

        if(routerGlyph.length == 0) routerGlyph = "r";
    }

    var result = "";
    var value = String(text);

    for(var i = 0; i < value.length; i++){
        var ch = value.charAt(i);
        result += (ch == " " || ch == "\n") ? ch : routerGlyph;
    }

    return result;
}

function routerizeTexts(source){
    var out = {};

    for(var key in source){
        if(!source.hasOwnProperty(key)) continue;

        out[key] = typeof source[key] == "object" ? routerizeTexts(source[key]) : routerize(source[key]);
    }

    return out;
}

var currentLang = "ru";

function detectLang(){
    var code = "";

    try{
        code = String(Core.bundle.getLocale().getLanguage());
    }catch(error){}

    if(code.length == 0){
        try{
            code = String(Core.settings.getString("locale", ""));
        }catch(error){}
    }

    code = code.toLowerCase();

    if(code.indexOf("router") >= 0) return "router";
    if(code.indexOf("ru") == 0) return "ru";
    if(code.indexOf("fr") == 0) return "fr";
    if(code.indexOf("es") == 0) return "es";
    if(code.indexOf("zh") == 0) return "zh";

    return "en";
}

function L(){
    if(currentLang == "router"){
        if(LANG_TEXT.router == null) LANG_TEXT.router = routerizeTexts(LANG_TEXT.en);
        return LANG_TEXT.router;
    }

    return LANG_TEXT[currentLang] || LANG_TEXT.en;
}

var LANG_SUFFIX = {en: "En", fr: "Fr", es: "Es", zh: "Zh"};

function metaText(meta, base){
    if(currentLang == "ru") return meta[base];

    if(currentLang == "router"){
        return routerize(meta[base + "En"] || meta[base]);
    }

    var suffix = LANG_SUFFIX[currentLang] || "En";

    return meta[base + suffix] || meta[base + "En"] || meta[base];
}

function metaName(meta){
    return metaText(meta, "name");
}

function metaDesc(meta){
    return metaText(meta, "description");
}

// Применяет язык игры ко всем текстам мода
function applyLanguage(){
    currentLang = detectLang();

    var texts = L();

    for(var key in texts.T){
        if(texts.T.hasOwnProperty(key)) T[key] = texts.T[key];
    }

    HIDDEN_TEXT.name = texts.hiddenName;
    HIDDEN_TEXT.desc = texts.hiddenDesc;
    STEAM_TEXT = texts.steam;

    RESET.button = texts.resetButton;
    RESET.title = texts.resetTitle;
    RESET.text = texts.resetText;
    RESET.done = texts.resetDone;
}

var fStatus = "all";
var fCamp = "all";
var query = "";

var list = null;
var dialog = null;
var countLabel = null;

var catalog = {};
var catalogEntries = [];

var menuButtonRegistered = false;

var iconTextures = {};
var iconDrawables = {};
var modRoot = null;

var achievementState = {};
var achievementStateInitialized = false;

var updateCounter = 0;
var scanInterval = 30;
var scanBusy = false;

var achievementIds = {
    router: "researchRouter",
    directAssault: "issueAttackCommand",
    efficiency: "coolTurret",
    slayer: "defeatBoss",
    create: "place10kBlocks",
    scrapper: "kill1kEnemies",
    material1: "obtainTitanium",
    cleanup: "break100Boulders",
    production1: "produce5kMin",
    blitz: "defeatAttack5Waves",
    mending: "buildMendProjector",
    manual: "researchLogic",
    begins: "buildGroundFactory",
    terrainBoost: "terrainBoost",
    headStart: "drop10kitems",
    acceleration: "useAccelerator",
    overload: "shockWetEnemy",
    raze: "destroy1kBlocks",
    material2: "obtainThorium",
    incinerate: "useFlameAmmo",
    directControl: "controlTurret",
    legions: "build1000Units",
    flock: "active10Polys",
    hovercraft: "hovercraft",
    liftoff: "launchItemPad",
    smallEmpire: "control10Sectors",
    classicMode: "enablePixelation",
    swarm: "active100Units",
    coreRain: "launch30Times",
    highCapacity: "store1milPower",
    modified: "installMod",
    ignition: "powerupImpactReactor",
    endlessShipments: "launch100kItems",
    conqueror: "win10Attack",
    browser: "downloadMapWorkshop",
    blackout: "negative10kPower",
    overdrive: "buildOverdriveProjector",
    loneGuardian: "survive10WavesNoBlocks",
    tenacious: "survive100Waves",
    fullExperience: "fullExperience",
    production2: "produce50kMin",
    airborne: "boostUnit",
    invulnerable: "buildMeltdownSpectre",
    kamikaze: "suicideBomb",
    architect: "create20Schematics",
    loadout: "launchCoreSchematic",
    deflection: "killEnemyPhaseWall",
    escalation: "buildT5",
    shieldsDown: "breakForceProjector",
    powerSurge: "positive100kPower",
    collector: "fillCoreAllCampaign",
    serpuloCompletion: "completeSerpulo",
    scholar: "openWiki",
    researcher: "researchAll",
    brittle: "blastFrozenUnit",
    roboticist: "buildAllUnits",
    distribution: "allTransportOneMap",
    vengeance: "destroyScatterFlare",
    hackerman: "openConsole",
    outbreak: "neoplasmWater",
    erekirCompletion: "completeErekir",
    behindEnemyLines: "dropUnitsCoreZone",
    purge: "kill100kEnemies",
    airlift: "pickupT5",
    stockpile: "have10mItems",
    neutralized: "shockwaveTowerUse",
    mapper: "make10maps",
    creator: "publishMap",
    contamination: "neoplasiaExplosion",
    globalSweep: "break10000Boulders",
    crowd: "hostServer10",
    serpuloMastery: "allBlocksSerpulo",
    champion: "win10PvP",
    globalDomination: "captureAllSectors",
    erekirMastery: "allBlocksErekir",
    againstAllOdds: "killEclipseDuo",
    designer: "create500Schematics",
    lethalPayload: "killMassDriver",

    heresy: "chainRouters",
    youShouldHaveListened: "dieExclusion",
    spectacularDisaster: "overheatReactor",
    ultimateForm: "becomeRouter",
    navalUnit: "drown",
    inefficiency: "buildWexWater",
    spiral: "circleConveyor",
    badIdea: "blastGenerator",
    routerSecret: "routerLanguage",
    unfortunately: "useAnimdustryEmoji"
};

var HIDDEN_TEXT = {
    name: "Скрытое достижение",
    desc: "Выполните достижение что бы увидеть как его получить",
    icon: "Closed_Achievement .png"
};

// Достижения, созданные для Steam-версии
var STEAM_ONLY = {
    downloadMapWorkshop: true,
    publishMap: true
};

var STEAM_TEXT = "";

// В релизной сборке (без Steam) эти достижения не показываются и не считаются
function steamBuild(){
    try{
        return !!Vars.steam;
    }catch(error){
        return false;
    }
}

// --------------------------------------------------
// CATALOG
// --------------------------------------------------

function loadCatalog(){
    catalog = {};
    catalogEntries = [];

    try{
        var mod = Vars.mods.getMod(MOD);

        if(mod == null){
            Log.err("[AchievementsTab] Mod not found: " + MOD);
            return;
        }

        modRoot = mod.root;

        var file = modRoot.child("achievements.json");

        if(!file.exists()){
            Log.err("[AchievementsTab] achievements.json not found");
            return;
        }

        var json = new Packages.arc.util.serialization.JsonReader().parse(file);
        var entries = json.get("achievements");

        if(entries == null || !entries.isArray()){
            Log.err("[AchievementsTab] Invalid achievements.json");
            return;
        }

        var seen = {};

        for(var i = 0; i < entries.size; i++){
            try{
                var item = entries.get(i);
                var key = String(item.getString("key", ""));

                if(key.length == 0 || seen[key]) continue;

                seen[key] = true;

                var meta = {
                    key: key,
                    name: item.getString("name", key),
                    description: item.getString("description", ""),
                    nameEn: item.getString("nameEn", ""),
                    descriptionEn: item.getString("descriptionEn", ""),
                    nameFr: item.getString("nameFr", ""),
                    descriptionFr: item.getString("descriptionFr", ""),
                    nameEs: item.getString("nameEs", ""),
                    descriptionEs: item.getString("descriptionEs", ""),
                    nameZh: item.getString("nameZh", ""),
                    descriptionZh: item.getString("descriptionZh", ""),
                    icon: item.getString("icon", ""),
                    campaign: item.getString("campaign", "all"),
                    hidden: item.getBoolean("hidden", false)
                };

                catalog[key] = meta;
                catalogEntries.push(meta);

            }catch(error){
                Log.err("[AchievementsTab] Catalog entry error: " + error);
            }
        }

        Log.info("[AchievementsTab] Loaded " + catalogEntries.length + " entries");

    }catch(error){
        Log.err("[AchievementsTab] Catalog error: " + error);
    }
}

// --------------------------------------------------
// ACHIEVEMENT ENUM
// --------------------------------------------------

function getAchievement(id){
    if(!id) return null;

    try{
        return Packages.mindustry.service.Achievement.valueOf(String(id));
    }catch(error){
        return null;
    }
}

function getAllAchievements(){
    try{
        return Packages.mindustry.service.Achievement.values();
    }catch(error){
        Log.err("[AchievementsTab] Cannot read achievement enum: " + error);
        return [];
    }
}

// --------------------------------------------------
// VALIDATE IDS
// --------------------------------------------------

function validateAchievementIds(){
    var missing = [];
    var used = {};
    var validCount = 0;

    for(var i = 0; i < catalogEntries.length; i++){
        var key = catalogEntries[i].key;
        var id = achievementIds[key];

        if(!id){
            missing.push(key + " -> NO MAPPING");
            continue;
        }

        validCount++;

        if(used[id]){
            Log.err("[AchievementsTab] Duplicate ID: " + id);
        }

        used[id] = true;
    }

    Log.info("[AchievementsTab] Catalog entries: " + catalogEntries.length);
    Log.info("[AchievementsTab] Local mappings: " + validCount);

    for(var i = 0; i < missing.length; i++){
        Log.err("[AchievementsTab] Missing mapping: " + missing[i]);
    }
}


// --------------------------------------------------
// PROGRESS
// --------------------------------------------------

function getProgress(id){
    var result = {
        current: 0,
        target: 0,
        progress: false
    };

    if(!id) return result;

    try{
        var data = Conditions.progress(String(id));

        if(data != null){
            result.current = Number(data.current || 0);
            result.target = Number(data.target || 0);
            result.progress = !!data.progress;
        }
    }catch(error){
        Log.err("[AchievementsTab] Progress error: " + error);
    }

    return result;
}


// --------------------------------------------------
// STATE
// --------------------------------------------------

function readAchievementState(){
    var result = {};

    for(var key in achievementIds){
        if(!achievementIds.hasOwnProperty(key)) continue;

        var id = achievementIds[key];

        try{
            result[id] = !!Conditions.isDone(id);
        }catch(error){
            result[id] = false;
            Log.err("[AchievementsTab] State error: " + id + " / " + error);
        }
    }

    return result;
}

function initializeAchievementState(){
    try{
        applyLanguage();
    }catch(error){
        Log.err("[AchievementsTab] Language error: " + error);
    }

    try{
        Conditions.init();
    }catch(error){
        Log.err("[AchievementsTab] Initialization error: " + error);
    }

    try{
        achievementState = readAchievementState();
    }catch(error){
        Log.err("[AchievementsTab] State read error: " + error);
    }

    // Цикл обновления запускается в любом случае
    achievementStateInitialized = true;

    Log.info("[AchievementsTab] Local achievement state initialized");
}

// --------------------------------------------------
// CONSOLE DIAGNOSTICS (проверка каждого достижения)
// --------------------------------------------------

function printSelfTest(when){
    try{
        Log.info("[AchievementsTab] ===== Глубокая проверка API игры (" + when + ") =====");

        var tests = Conditions.selfTest();
        var bad = 0;

        for(var t = 0; t < tests.length; t++){
            if(!tests[t].ok) bad++;

            Log.info("[AchievementsTab] [API " + (t + 1) + "/" + tests.length + "] " +
                (tests[t].ok ? "OK   " : "ОШИБКА ") + tests[t].name + " -> " + tests[t].text);
        }

        Log.info("[AchievementsTab] ===== API (" + when + "): ошибок " + bad + " из " + tests.length + " =====");
    }catch(error){
        Log.err("[AchievementsTab] Self test error: " + error);
    }
}

var inGameSelfTestDone = false;

// Повторная проверка уже внутри игры (при запуске мира ещё нет игрока и юнитов)
Events.on(WorldLoadEvent, cons(function(){
    if(inGameSelfTestDone) return;
    inGameSelfTestDone = true;

    Timer.schedule(run(function(){
        printSelfTest("внутри игры");
    }), 6);
}));

// --------------------------------------------------
// НАСТРОЙКИ: отдельная категория «Достижения» (как «Игра», «Графика», «Звук»)
// --------------------------------------------------

var SANDBOX_KEY = "achievementsTabSandbox";
var NUMBERS_KEY = "achievementsTabNumbers";
var NUMBERS_ALPHA_KEY = "achievementsTabNumbersAlpha";
var UNLOCK_ICON_KEY = "achievementsTabUnlockIcon";
var STEAM_KEY = "achievementsTabSteam";

// Показывать ли «Обозревателя» и «Создателя» в релизной сборке (по умолчанию нет)
function showSteamOnly(){
    try{
        return !!Core.settings.getBool(STEAM_KEY, false);
    }catch(error){
        return false;
    }
}

function steamHidden(id){
    return STEAM_ONLY[id] === true && !steamBuild() && !showSteamOnly();
}

var syncTick = 0;
var lastSandboxSetting = null;
var settingsCategoryAdded = false;

function showNumbers(){
    try{
        return !!Core.settings.getBool(NUMBERS_KEY, true);
    }catch(error){
        return true;
    }
}

// Прозрачность нумерации: 0..100 % (по умолчанию 50 %)
function numbersColor(){
    var percent = 50;

    try{
        percent = Number(Core.settings.get(NUMBERS_ALPHA_KEY, 50));
    }catch(error){}

    if(!isFinite(percent)) percent = 50;

    percent = Math.max(0, Math.min(100, percent));

    return new Color(1, 1, 1, percent / 100);
}

function showUnlockIcon(){
    try{
        return !!Core.settings.getBool(UNLOCK_ICON_KEY, true);
    }catch(error){
        return true;
    }
}

// Читает значение флажка из настроек игры (меняется только когда изменился сам флажок)
function syncSandboxSetting(){
    try{
        var value = !!Core.settings.getBool(SANDBOX_KEY, false);

        if(lastSandboxSetting === null || value !== lastSandboxSetting){
            lastSandboxSetting = value;
            Conditions.options.sandbox = value;
        }
    }catch(error){}
}

// --------------------------------------------------
// Содержимое настроек (обычные элементы интерфейса, работают в любой таблице)
// --------------------------------------------------

// В области скриптов нет готовой обёртки boolc, поэтому создаём интерфейс Boolc сами
function makeBoolc(callback){
    return new Packages.arc.func.Boolc({
        get: function(value){
            callback(!!value);
        }
    });
}

// Рекурсивный обход элементов интерфейса
function walkElements(root, visitor){
    if(root == null) return false;
    if(visitor(root) === true) return true;

    try{
        if(root instanceof Packages.arc.scene.Group){
            var children = root.getChildren();

            for(var i = 0; i < children.size; i++){
                if(walkElements(children.get(i), visitor)) return true;
            }
        }
    }catch(error){}

    return false;
}

function addSettingCheck(table, label, key, def, onChange){
    table.check(label, !!Core.settings.getBool(key, def), makeBoolc(function(value){
        Core.settings.put(key, !!value);

        if(onChange != null) onChange(!!value);
    })).left().padTop(8).row();
}

function addSettingSlider(table, label, key, def, min, max, step){
    var current = Number(Core.settings.get(key, def));

    if(!isFinite(current)) current = def;

    var title = new Packages.arc.scene.ui.Label(label + ": " + Math.round(current) + "%");

    table.add(title).left().padTop(8).row();

    var slider = new Packages.arc.scene.ui.Slider(min, max, step, false);
    slider.setValue(current);

    slider.moved(new Packages.arc.func.Floatc({
        get: function(value){
            var rounded = Math.round(value);

            Core.settings.put(key, Packages.java.lang.Integer.valueOf(rounded));
            title.setText(label + ": " + rounded + "%");
        }
    }));

    table.add(slider).width(300).left().padTop(2).row();
}

// Названия настроек игра берёт из своих языковых строк
function registerSettingTitles(){
    try{
        var props = Core.bundle.getProperties();

        props.put("setting." + NUMBERS_ALPHA_KEY + ".name", L().numbersAlphaOption);
        props.put("setting." + NUMBERS_KEY + ".name", L().numbersOption);
        props.put("setting." + UNLOCK_ICON_KEY + ".name", L().unlockIconOption);
        props.put("setting." + STEAM_KEY + ".name", L().steamOption);
    }catch(error){
        Log.err("[AchievementsTab] Setting titles error: " + error);
    }
}

// Порядок: ползунок, затем флажки
function buildAchievementSettings(table){
    var official = typeof table.checkPref == "function" && typeof table.sliderPref == "function";

    if(official){
        // Настройки в стиле игры (кружок и название)
        registerSettingTitles();

        try{
            table.sliderPref(NUMBERS_ALPHA_KEY, 50, 0, 100, 5,
                new Packages.mindustry.ui.dialogs.SettingsMenuDialog.StringProcessor({
                    get: function(value){
                        return value + "%";
                    }
                })
            );
        }catch(error){
            Log.err("[AchievementsTab] Setting error (opacity): " + error);
        }

        // Каждый флажок добавляется отдельно: ошибка одного не должна убирать остальные
        var simple = [
            [NUMBERS_KEY, true, "numbers"],
            [UNLOCK_ICON_KEY, true, "unlock icon"],
            [STEAM_KEY, false, "steam"]
        ];

        for(var i = 0; i < simple.length; i++){
            try{
                table.checkPref(simple[i][0], simple[i][1]);
            }catch(error){
                Log.err("[AchievementsTab] Setting error (" + simple[i][2] + "): " + error);
            }
        }

        return;
    }

    // Запасной вариант: обычные элементы интерфейса
    try{
        addSettingSlider(table, L().numbersAlphaOption, NUMBERS_ALPHA_KEY, 50, 0, 100, 5);
    }catch(error){
        Log.err("[AchievementsTab] Setting error (opacity): " + error);
    }

    try{
        addSettingCheck(table, L().numbersOption, NUMBERS_KEY, true, null);
        addSettingCheck(table, L().unlockIconOption, UNLOCK_ICON_KEY, true, null);
        addSettingCheck(table, L().steamOption, STEAM_KEY, false, null);
    }catch(error){
        Log.err("[AchievementsTab] Setting error (checkboxes): " + error);
    }
}

// Добавляет в «Настройки» категорию «Достижения» штатным способом игры для модов (addCategory)
function addSettingsCategory(){
    if(settingsCategoryAdded) return;

    try{
        Vars.ui.settings.addCategory(T.title, Icon.star, cons(function(table){
            buildAchievementSettings(table);
        }));

        settingsCategoryAdded = true;

        Log.info("[AchievementsTab] Settings category registered");
    }catch(error){
        Log.err("[AchievementsTab] Settings category error: " + error);
    }
}

// Запасной вариант: свой пункт «Достижения» в меню настроек и своё окно настроек
var achievementSettingsDialog = null;
var settingsMenuTick = 0;
var SETTINGS_BUTTON = "achievementsTabSettings";

function openAchievementSettings(){
    try{
        if(achievementSettingsDialog == null){
            achievementSettingsDialog = new BaseDialog(T.title);
            achievementSettingsDialog.addCloseButton();
        }

        achievementSettingsDialog.cont.clear();

        var content = new Table();
        content.top().left();

        buildAchievementSettings(content);

        achievementSettingsDialog.cont.pane(content).grow().pad(10);
        achievementSettingsDialog.show();
    }catch(error){
        Log.err("[AchievementsTab] Settings dialog error: " + error);
    }
}

function patchSettingsMenu(){
    try{
        var settings = Vars.ui.settings;

        if(settings == null || Core.scene.getDialog() != settings) return;

        // Категория уже добавлена штатным способом — запасной пункт не нужен
        if(settingsCategoryAdded) return;

        var anchors = [String(Core.bundle.get("settings.game")), String(Core.bundle.get("settings.graphics"))];
        var menu = null;

        walkElements(settings, function(element){
            if(element instanceof Packages.arc.scene.ui.TextButton){
                if(anchors.indexOf(String(element.getText())) >= 0 && element.parent != null){
                    menu = element.parent;
                    return true;
                }
            }

            return false;
        });

        if(menu == null) return;

        // Категория уже есть (добавлена игрой или нами)
        var children = menu.getChildren();

        for(var i = 0; i < children.size; i++){
            var child = children.get(i);

            if(String(child.name) == SETTINGS_BUTTON) return;

            if(child instanceof Packages.arc.scene.ui.TextButton && String(child.getText()) == String(T.title)){
                return;
            }
        }

        var cell = menu.button(T.title, Icon.star, Styles.flatt, run(function(){
            openAchievementSettings();
        }));

        try{
            cell.marginLeft(8);
        }catch(ignore){}

        try{
            cell.name(SETTINGS_BUTTON);
        }catch(ignore){}

        menu.row();

        Log.info("[AchievementsTab] Settings menu entry added");
    }catch(error){
        Log.err("[AchievementsTab] Settings menu patch error: " + error);
    }
}

function runDiagnostics(){
    try{
        var version = "?";

        try{
            version = String(Packages.mindustry.core.Version.build) + " (" +
                String(Packages.mindustry.core.Version.type) + ")";
        }catch(ignore){}

        Log.info("[AchievementsTab] ===== Проверка условий достижений, версия игры: " + version + " =====");
        Log.info("[AchievementsTab] Команда консоли: Achivevements.sandbox = true / false (достижения на картах-песочницах, сейчас: " + Conditions.options.sandbox + ")");

        // Только достижения, которые показываются в этой сборке
        var entries = [];

        for(var n = 0; n < catalogEntries.length; n++){
            var candidate = catalogEntries[n];

            if(steamHidden(achievementIds[candidate.key])) continue;

            entries.push(candidate);
        }

        var total = entries.length;
        var withCode = 0;
        var working = 0;

        for(var i = 0; i < total; i++){
            var meta = entries[i];
            var id = achievementIds[meta.key];
            var info = id != null ? Conditions.describe(id) : {code: false, ok: false, text: "КОДА НЕТ (нет связи с ID)"};

            if(info.code) withCode++;
            if(info.ok) working++;

            var number = (i + 1 < 10 ? "0" : "") + (i + 1);

            Log.info(
                "[AchievementsTab] [Проверка " + number + "/" + total + "] " +
                meta.key + " (" + id + ") | КОД: " + (info.code ? "ЕСТЬ" : "НЕТ") +
                " | " + (info.ok ? "РАБОТАЕТ" : "НЕ РАБОТАЕТ") + " | " + info.text
            );
        }

        Log.info("[AchievementsTab] ===== Итого: с кодом " + withCode + "/" + total +
            ", способ получения доступен " + working + "/" + total + " =====");

        printSelfTest("при запуске игры");
    }catch(error){
        Log.err("[AchievementsTab] Diagnostics error: " + error);
    }
}

// --------------------------------------------------
// NOTIFICATIONS
// --------------------------------------------------

function findMetaById(id){
    for(var i = 0; i < catalogEntries.length; i++){
        var meta = catalogEntries[i];

        if(achievementIds[meta.key] == id){
            return meta;
        }
    }

    return null;
}

function notifyAchievement(meta){
    if(meta == null) return;

    try{
        if(Vars.ui != null && Vars.ui.hudfrag != null){
            // Иконка самого достижения или просто звезда (настройка «Достижения»)
            var toastIcon = Icon.star;

            if(showUnlockIcon()){
                try{
                    toastIcon = iconFor(meta);
                }catch(error){
                    toastIcon = Icon.star;
                }
            }

            Vars.ui.hudfrag.showToast(
                toastIcon,
                L().unlocked + metaName(meta)
            );
        }
    }catch(error){
        Log.err("[AchievementsTab] Toast error: " + error);
    }
}

// --------------------------------------------------
// CHECK COMPLETION
// --------------------------------------------------

function scanAchievements(){
    if(!achievementStateInitialized || scanBusy) return;

    scanBusy = true;

    try{
        var currentState = readAchievementState();
        var changed = false;

        for(var id in currentState){
            if(!currentState.hasOwnProperty(id)) continue;

            if(achievementState[id] !== true && currentState[id] === true){
                changed = true;

                var meta = findMetaById(id);

                if(meta != null){
                    notifyAchievement(meta);
                }

                Log.info("[AchievementsTab] Unlocked: " + id);
            }
        }

        achievementState = currentState;

        if(changed){
            rebuild();
        }

    }catch(error){
        Log.err("[AchievementsTab] Scan error: " + error);
    }finally{
        scanBusy = false;
    }
}

// --------------------------------------------------
// COLLECT
// --------------------------------------------------

function collect(){
    var out = [];
    var number = 0;

    for(var i = 0; i < catalogEntries.length; i++){
        try{
            var meta = catalogEntries[i];
            var id = achievementIds[meta.key] || "";

            // «Обозреватель» и «Создатель» существуют только в Steam-сборке
            if(steamHidden(id)) continue;

            number++;

            var done = false;

            if(id.length > 0){
                try{
                    done = !!Conditions.isDone(id);
                }catch(error){
                    Log.err("[AchievementsTab] Collect state error: " + id + " / " + error);
                }
            }

            var progress = getProgress(id);

            if(done){
                progress.progress = false;
            }

            var hiddenFlag = !!meta.hidden;
            var locked = hiddenFlag && !done;

            out.push({
                index: number,
                steam: STEAM_ONLY[id] === true && !steamBuild(),
                key: meta.key,
                id: id,
                name: locked ? HIDDEN_TEXT.name : metaName(meta),
                desc: locked ? HIDDEN_TEXT.desc : metaDesc(meta),
                icon: locked ? HIDDEN_TEXT.icon : meta.icon,
                locked: locked,
                done: done,
                prog: !done && !locked && !(STEAM_ONLY[id] === true && !steamBuild()) && progress.progress,
                current: progress.current,
                target: progress.target,
                hidden: !!meta.hidden,

                // Это локальные достижения мода,
                // поэтому проверять их через игровой enum нельзя.
                linked: locked || (STEAM_ONLY[id] === true && !steamBuild()) || id.length > 0 && (
                    Conditions.hasCondition(id) ||
                    Conditions.isDone(id)
            )
            });

        }catch(error){
            Log.err("[AchievementsTab] Collect error: " + error);
        }
    }

    return out;
}

// --------------------------------------------------
// COUNTER
// --------------------------------------------------

function refreshCounter(){
    if(countLabel == null) return;

    var all = collect();
    var done = 0;

    for(var i = 0; i < all.length; i++){
        if(all[i].done) done++;
    }

    countLabel.setText(L().counter + done + " / " + all.length);
}

// --------------------------------------------------
// ICONS
// --------------------------------------------------

function iconFor(e){
    var file = String(e.icon || "");

    if(file.length == 0 || modRoot == null){
        return new TextureRegionDrawable(Core.atlas.find("error"));
    }

    if(iconDrawables[file] != null){
        return iconDrawables[file];
    }

    try{
        var path = modRoot.child("sprites")
            .child("achievements")
            .child(file);

        if(!path.exists()){
            Log.err("[AchievementsTab] Image not found: " + file);
            return new TextureRegionDrawable(Core.atlas.find("error"));
        }

        var texture = new Texture(path);

        texture.setFilter(
            Packages.arc.graphics.Texture.TextureFilter.linear,
            Packages.arc.graphics.Texture.TextureFilter.linear
        );

        var drawable = new TextureRegionDrawable(new TextureRegion(texture));

        iconTextures[file] = texture;
        iconDrawables[file] = drawable;

        return drawable;

    }catch(error){
        Log.err("[AchievementsTab] Texture error: " + file + " / " + error);
        return new TextureRegionDrawable(Core.atlas.find("error"));
    }
}

// --------------------------------------------------
// FILTERS
// --------------------------------------------------

function matches(e){
    if(fStatus == "done" && !e.done) return false;
    if(fStatus == "prog" && !e.prog) return false;

    if(fStatus == "todo" && (e.done || e.prog)){
        return false;
    }

    if(query.length > 0){
        var q = query.toLowerCase();

        // У скрытых невыполненных достижений ищем только по показанному тексту
        var text = (e.locked ? (e.name + " " + e.desc) : (
            e.name + " " +
            e.desc + " " +
            e.key + " " +
            e.id
        )).toLowerCase();

        if(text.indexOf(q) < 0) return false;
    }

    return true;
}

// --------------------------------------------------
// LIST
// --------------------------------------------------

function rebuild(){
    if(list == null) return;

    list.clear();

    var all = collect();
    var count = 0;

    for(var i = 0; i < all.length; i++){
        (function(e){
            if(!matches(e)) return;

            count++;

            list.table(Styles.black6, cons(function(row){
                row.left();

                var image = row.image(iconFor(e)).size(68).pad(7);
                image.color((e.done || e.locked) ? Color.white : Color.gray);

                row.table(cons(function(info){
                    info.left();

                    info.add(e.name)
                        .color(Pal.accent)
                        .left()
                        .wrap()
                        .growX()
                        .row();

                    if(e.desc.length > 0){
                        info.add(e.desc)
                            .left()
                            .wrap()
                            .growX()
                            .row();
                    }

                    if(e.prog && e.target > 0){
                        info.add(String(e.current) + " / " + String(e.target))
                            .color(Color.yellow)
                            .left()
                            .row();
                    }

                    if(!e.linked){
                        info.add(L().missingId + e.id)
                            .color(Color.red)
                            .left()
                            .row();
                    }

                })).growX().left().pad(6);

                // Нумерация (текст наполовину прозрачный), включается в настройках
                if(showNumbers()){
                    row.add(String(e.index)).color(numbersColor()).pad(4);
                }

                var statusIcon = e.done
                    ? Icon.ok
                    : (e.steam ? Icon.warning : (e.prog ? Icon.star : Icon.cancel));

                var statusColor = e.done
                    ? Color.green
                    : (e.steam ? Color.red : (e.prog ? Color.yellow : Color.gray));

                var statusCell = row.image(statusIcon)
                    .size(30)
                    .pad(12)
                    .color(statusColor);

                if(e.steam && !e.done){
                    try{
                        var statusImage = statusCell.get();

                        statusImage.touchable = Packages.arc.scene.event.Touchable.enabled;

                        statusImage.addListener(new Packages.arc.scene.ui.Tooltip(cons(function(tip){
                            tip.background(Styles.black6).margin(6);
                            tip.add(STEAM_TEXT).wrap().width(320);
                        })));

                        // Для мобильных: нажатие показывает то же сообщение
                        statusImage.clicked(run(function(){
                            Vars.ui.showInfoToast(STEAM_TEXT, 4);
                        }));
                    }catch(error){
                        Log.err("[AchievementsTab] Steam tooltip error: " + error);
                    }
                }


            })).growX().pad(3).row();

        })(all[i]);
    }

    if(count == 0){
        list.add(T.empty).color(Color.gray).pad(20);
    }

    refreshCounter();
}

// --------------------------------------------------
// FILTER BUTTON
// --------------------------------------------------

function fbtn(table, label, value, type){
    table.button(label, Styles.flatTogglet, run(function(){
        if(type == "status"){
            fStatus = value;
        }else{
            fCamp = value;
        }

        rebuild();
    }))
    .checked(boolf(function(){
        return type == "status" ? fStatus == value : fCamp == value;
    }))
    .height(44)
    .minWidth(0)
    .growX()
    .pad(2);
}

// --------------------------------------------------
// DIALOG
// --------------------------------------------------

function build(){
    dialog = new BaseDialog(T.title);

    dialog.cont.table(cons(function(t){
        t.defaults().growX();

        fbtn(t, T.all, "all", "status");
        fbtn(t, T.done, "done", "status");
        fbtn(t, T.prog, "prog", "status");
        fbtn(t, T.todo, "todo", "status");

    })).growX().row();

    dialog.cont.table(cons(function(t){
        t.left();

        t.image(Icon.zoom).size(28).pad(5);

        t.field(query, cons(function(s){
            query = String(s);
            rebuild();
        }))
        .growX()
        .height(44)
        .minWidth(250);

    })).growX().pad(4).row();


    countLabel = dialog.cont.add(L().counter + "0 / 0")
        .color(Pal.accent)
        .left()
        .pad(6)
        .get();

    dialog.cont.row();

    list = new Table();
    list.top();

    var pane = new ScrollPane(list);
    pane.setFadeScrollBars(false);
    pane.setScrollingDisabled(true, false);

    dialog.cont.add(pane).grow().pad(6).row();

    dialog.addCloseButton();

    dialog.shown(run(function(){
        rebuild();
    }));
}

// --------------------------------------------------
// OPEN
// --------------------------------------------------

function openDialog(){
    try{
        applyLanguage();
    }catch(error){
        Log.err("[AchievementsTab] Language error: " + error);
    }

    try{
        Conditions.runtimeReport();
    }catch(error){
        Log.err("[AchievementsTab] Report error: " + error);
    }

    if(dialog == null){
        build();
    }

    rebuild();
    dialog.show();
}

// --------------------------------------------------
// MENU
// --------------------------------------------------

function rebuildMenu(){
    try{
        var menu = Vars.ui.menufrag;
        var methodName = Vars.mobile ? "buildMobile" : "buildDesktop";
        var methods = menu.getClass().getDeclaredMethods();

        for(var i = 0; i < methods.length; i++){
            var method = methods[i];

            if(String(method.getName()) == methodName &&
                method.getParameterTypes().length == 0){

                method.setAccessible(true);

                var args = Packages.java.lang.reflect.Array.newInstance(
                    Packages.java.lang.Object,
                    0
                );

                method.invoke(menu, args);
                return true;
            }
        }

    }catch(error){
        Log.err("[AchievementsTab] Menu rebuild error: " + error);
    }

    return false;
}

function addMenuButton(){
    try{
        var menu = Vars.ui.menufrag;

        if(menu == null || menuButtonRegistered) return;

        menu.addButton(T.title, Icon.star, run(function(){
            openDialog();
        }));

        menuButtonRegistered = true;

        Log.info("[AchievementsTab] Menu button registered");

        rebuildMenu();

    }catch(error){
        Log.err("[AchievementsTab] Menu button error: " + error);
    }
}

// --------------------------------------------------
// RESET ACHIEVEMENTS (SETTINGS BUTTON)
// --------------------------------------------------

var RESET_BUTTON = "achievementsTabReset";
var pausePatchTick = 0;
var dataPatchTick = 0;

var RESET = {
    button: "Сбросить все достижения",
    title: "Сбросить все достижения",
    text: "Весь прогресс достижений будет безвозвратно удалён.\nПродолжить?",
    done: "Все достижения сброшены"
};

function resetAchievements(){
    try{
        Conditions.reset();

        achievementState = readAchievementState();
        rebuild();
        refreshCounter();

        try{
            Vars.ui.showInfoToast(RESET.done, 3);
        }catch(ignore){}

        Log.info("[AchievementsTab] Achievements reset by user");
    }catch(error){
        Log.err("[AchievementsTab] Reset error: " + error);
    }
}

function confirmReset(){
    try{
        Vars.ui.showConfirm(RESET.title, RESET.text, run(function(){
            resetAchievements();
        }));
    }catch(error){
        Log.err("[AchievementsTab] Confirm dialog error: " + error);
    }
}

// Ищет таблицу с кнопками очистки в окне «Игровые данные»
function findDataButtonsTable(dialog){
    try{
        if(dialog == null || dialog.cont == null) return null;

        var wanted = [
            String(Core.bundle.get("settings.cleardata")),
            String(Core.bundle.get("settings.clearsaves")),
            String(Core.bundle.get("settings.clearresearch")),
            String(Core.bundle.get("settings.clearcampaignsaves"))
        ];

        var children = dialog.cont.getChildren();

        for(var i = 0; i < children.size; i++){
            var element = children.get(i);

            if(!(element instanceof Table)) continue;

            var inner = element.getChildren();

            for(var j = 0; j < inner.size; j++){
                var button = inner.get(j);

                if(button instanceof Packages.arc.scene.ui.TextButton){
                    var label = String(button.getText());

                    for(var k = 0; k < wanted.length; k++){
                        if(label == wanted[k]) return element;
                    }
                }
            }
        }
    }catch(error){}

    return null;
}

// --------------------------------------------------
// PAUSE MENU: кнопка «Достижения» отдельным рядом под остальными, по центру
// --------------------------------------------------

var PAUSE_BUTTON = "achievementsTabPause";

// Есть ли у таблицы прямой потомок с таким именем
function hasChildNamed(table, name){
    try{
        var children = table.getChildren();

        for(var i = 0; i < children.size; i++){
            if(String(children.get(i).name) == name) return true;
        }
    }catch(error){}

    return false;
}

function patchPauseMenu(){
    try{
        var paused = Vars.ui.paused;

        if(paused == null || Core.scene.getDialog() != paused) return;
        if(hasChildNamed(paused.cont, PAUSE_BUTTON)) return;

        // Число колонок считаем до добавления нового ряда
        var columns = 1;

        try{
            columns = Math.max(1, Number(paused.cont.getColumns()));
        }catch(ignore){}

        paused.cont.row();

        var cell = paused.cont.button(T.title, Icon.star, run(function(){
            try{
                paused.hide();
            }catch(ignore){}

            openDialog();
        }));

        // Телефон: значок сверху, подпись снизу (как у остальных кнопок меню паузы)
        if(Vars.mobile){
            try{
                var button = cell.get();
                var label = button.getLabel();

                button.clearChildren();
                button.image(Icon.star).size(Vars.iconMed).row();

                label.setWrap(true);
                label.setAlignment(Packages.arc.util.Align.center);

                button.add(label).growX();
            }catch(error){
                Log.err("[AchievementsTab] Mobile pause button style error: " + error);
            }
        }

        // На всю ширину ряда: кнопка оказывается по центру
        try{
            cell.colspan(columns);
        }catch(ignore){}

        try{
            cell.name(PAUSE_BUTTON);
        }catch(ignore){}
    }catch(error){
        Log.err("[AchievementsTab] Pause menu button error: " + error);
    }
}

// Добавляет кнопку в «Настройки → Игровые данные» рядом с остальными очистками
function patchDataDialog(){
    try{
        var dialog = Core.scene.getDialog();
        if(dialog == null) return;

        var table = findDataButtonsTable(dialog);
        if(table == null) return;

        // Java-объекты в Rhino оборачиваются заново, сравнивать их через === нельзя,
        // поэтому наличие нашей кнопки определяем по имени элемента
        if(hasChildNamed(table, RESET_BUTTON)) return;

        table.row();

        var resetCell = table.button(RESET.button, Icon.trash, Styles.flatt, run(function(){
            confirmReset();
        })).marginLeft(4);

        try{
            resetCell.name(RESET_BUTTON);
        }catch(ignore){}

        // Запасной вариант: если «Параметры разработчика» найти не удалось — флажок песочницы здесь
        Log.info("[AchievementsTab] Reset button added to game data dialog");
    }catch(error){
        Log.err("[AchievementsTab] Data dialog patch error: " + error);
    }
}

// --------------------------------------------------
// INITIALIZATION
// --------------------------------------------------

loadCatalog();
validateAchievementIds();

Events.on(ClientLoadEvent, cons(function(){
    Log.info("[AchievementsTab] ClientLoadEvent received");

    try{
        exposeConsoleGlobals();
    }catch(error){
        Log.err("[AchievementsTab] Console expose error: " + error);
    }

    initializeAchievementState();
    addMenuButton();
    try{
        Core.settings.remove(SANDBOX_KEY);
    }catch(error){}

    addSettingsCategory();
    syncSandboxSetting();
    runDiagnostics();
}));

// --------------------------------------------------
// PERIODIC UPDATE
// --------------------------------------------------

Events.run(Trigger.update, run(function(){
    if(!achievementStateInitialized) return;

    // Условия достижений обновляются каждый кадр (их счётчики считаются в кадрах)
    try{
        Conditions.update();
    }catch(error){
        Log.err("[AchievementsTab] Update error: " + error);
    }

    settingsMenuTick++;

    if(settingsMenuTick >= 10){
        settingsMenuTick = 0;
        patchSettingsMenu();
    }

    syncTick++;

    if(syncTick >= 30){
        syncTick = 0;
        syncSandboxSetting();
    }

    pausePatchTick++;

    if(pausePatchTick >= 3){
        pausePatchTick = 0;
        patchPauseMenu();
    }

    dataPatchTick++;

    if(dataPatchTick >= 10){
        dataPatchTick = 0;
        patchDataDialog();
    }

    updateCounter++;

    if(updateCounter >= scanInterval){
        updateCounter = 0;
        scanAchievements();
    }
}));
