# NEMI OPTIMIZER - backend (solo libreria estandar de Python)
import http.server, json, subprocess, threading, uuid, webbrowser, os, sys, ctypes, platform, shutil, time, mimetypes

PORT = 8770  # distinto al de OPTIMIZER OSC (8765) para que ambas apps puedan convivir
HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}  # evita ataques de DNS rebinding desde paginas web
FROZEN = getattr(sys, "frozen", False)
APP_DIR = os.path.dirname(sys.executable) if FROZEN else os.path.dirname(os.path.abspath(__file__))
SRC_WEB = os.path.join(getattr(sys, "_MEIPASS", APP_DIR), "web")
DATA = os.path.join(APP_DIR, "NEMI_OPTIMIZER_files") if FROZEN else APP_DIR
WEB = os.path.join(DATA, "web")
LOGS = os.path.join(DATA, "logs")
W11 = os.path.join(DATA, "windows11")
CONF = os.path.join(DATA, "config.json")
MCT_URL = "https://go.microsoft.com/fwlink/?linkid=2156295"  # Media Creation Tool oficial de Windows 11
JOBS = {}
TOKENS = set()  # sesiones desbloqueadas de la seccion Windows 11 USB
LOCKED_CAT = "usb"
LAST_PING = [time.time()]
NOWIN = 0x08000000

def extract_files():
    """Al abrir el .exe copia la interfaz, el codigo y crea carpetas de logs junto al exe."""
    os.makedirs(LOGS, exist_ok=True)
    os.makedirs(W11, exist_ok=True)
    if FROZEN:
        shutil.copytree(SRC_WEB, WEB, dirs_exist_ok=True)
        src = os.path.join(sys._MEIPASS, "server.py")
        if os.path.exists(src): shutil.copy2(src, os.path.join(DATA, "server.py"))
        cfg = os.path.join(sys._MEIPASS, "config.json")  # PIN por defecto incluido
        if os.path.exists(cfg) and not os.path.exists(CONF): shutil.copy2(cfg, CONF)
        with open(os.path.join(DATA, "LEEME.txt"), "w", encoding="utf-8") as f:
            f.write("NEMI OPTIMIZER\n\nweb/   -> interfaz (React)\nlogs/  -> registro de cada tarea ejecutada\n"
                    "server.py -> codigo del motor de optimizacion\n\nSe recomienda ejecutar como Administrador.\n")

def ps(cmd):
    return ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", cmd]

CATS = {
    "limpieza": "Limpieza", "rendimiento": "Rendimiento", "red": "Red",
    "reparacion": "Reparacion", "diagnostico": "Diagnostico", "usb": "Windows 11 USB",
}
# id: (categoria, nombre, descripcion, duracion, comando)
ACTIONS = {
    "temp": ("limpieza", "Archivos temporales", "Borra los temporales del usuario y de Windows que ocupan espacio y ralentizan el disco.", "rapido",
        ps("$p=@($env:TEMP,'C:\\Windows\\Temp');$n=0;foreach($d in $p){Get-ChildItem $d -Recurse -Force -EA 0|%{try{Remove-Item $_.FullName -Recurse -Force -EA Stop;$n++}catch{}}};\"$n elementos eliminados\"")),
    "recycle": ("limpieza", "Vaciar papelera", "Elimina definitivamente los archivos de la papelera de reciclaje.", "rapido",
        ps("Clear-RecycleBin -Force -EA 0; 'Papelera vaciada'")),
    "wupdate": ("limpieza", "Cache de Windows Update", "Borra descargas viejas de actualizaciones ya instaladas. Libera varios GB.", "medio",
        ps("Stop-Service wuauserv -Force -EA 0; Remove-Item C:\\Windows\\SoftwareDistribution\\Download\\* -Recurse -Force -EA 0; Start-Service wuauserv -EA 0; 'Cache de Windows Update limpiada'")),
    "browser": ("limpieza", "Cache de navegadores", "Limpia la cache de Chrome y Edge (no borra contrasenas ni historial). Cierre los navegadores antes.", "rapido",
        ps("$c=@(\"$env:LOCALAPPDATA\\Google\\Chrome\\User Data\\Default\\Cache\",\"$env:LOCALAPPDATA\\Microsoft\\Edge\\User Data\\Default\\Cache\");foreach($d in $c){if(Test-Path $d){Remove-Item \"$d\\*\" -Recurse -Force -EA 0;\"Limpio: $d\"}}")),
    "components": ("limpieza", "Limpieza de componentes", "Usa DISM para eliminar versiones antiguas de componentes del sistema (WinSxS).", "lento",
        ["DISM", "/Online", "/Cleanup-Image", "/StartComponentCleanup"]),
    "hiber": ("limpieza", "Desactivar hibernacion", "Borra el archivo hiberfil.sys (del tamano de la RAM) y libera varios GB. Ideal con poco espacio en disco.", "rapido",
        ps("$f=(Get-Item C:\\hiberfil.sys -Force -EA 0).Length; powercfg /hibernate off; if($f){\"Hibernacion desactivada: $([math]::Round($f/1GB,1)) GB liberados\"}else{'Hibernacion desactivada'}")),
    "power": ("rendimiento", "Plan Alto rendimiento", "Activa el plan de energia de maximo rendimiento para que la CPU no se frene.", "rapido",
        ps("$h='8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c';$o='0c5e7fda-e8bf-4a96-9a85-a6e23a8c635c';powercfg /setactive $h 2>$null;"
           "if($LASTEXITCODE){powercfg /setactive $o 2>$null; if($LASTEXITCODE){powercfg -duplicatescheme $h $o | Out-Null; powercfg /setactive $o}};"
           "powercfg /getactivescheme")),
    "visual": ("rendimiento", "Efectos visuales ligeros", "Desactiva animaciones y transparencias de Windows; ideal para PCs con poca RAM o GPU integrada.", "rapido",
        ps("Set-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VisualEffects' VisualFXSetting 2 -Type DWord;"
           "Set-ItemProperty 'HKCU:\\Control Panel\\Desktop' UserPreferencesMask ([byte[]](0x90,0x12,0x03,0x80,0x10,0x00,0x00,0x00));"
           "Set-ItemProperty 'HKCU:\\Control Panel\\Desktop\\WindowMetrics' MinAnimate '0';"
           "Set-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' TaskbarAnimations 0 -Type DWord; Set-ItemProperty 'HKCU:\\Control Panel\\Desktop' MenuShowDelay '0'; Set-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize' EnableTransparency 0 -Type DWord -EA 0; 'Efectos optimizados (cierre sesion para aplicar)'")),
    "gamebar": ("rendimiento", "Desactivar Game DVR", "Apaga la grabacion en segundo plano de Xbox Game Bar que consume CPU y disco.", "rapido",
        ps("Set-ItemProperty 'HKCU:\\System\\GameConfigStore' GameDVR_Enabled 0 -Type DWord -EA 0; New-Item 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR' -Force | Out-Null; Set-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR' AppCaptureEnabled 0 -Type DWord; 'Game DVR desactivado'")),
    "sysmain": ("rendimiento", "Desactivar SysMain", "Detiene SysMain (Superfetch). Recomendado solo en PCs con disco duro HDD al 100%.", "rapido",
        ps("Stop-Service SysMain -Force -EA 0; Set-Service SysMain -StartupType Disabled; 'SysMain desactivado'")),
    "wsearch": ("rendimiento", "Pausar indexacion de busqueda", "Detiene Windows Search, que lee el disco constantemente. Recomendado en PCs con disco HDD lento.", "rapido",
        ps("Stop-Service WSearch -Force -EA 0; Set-Service WSearch -StartupType Manual; 'Indexacion en pausa (la busqueda de Windows sigue funcionando, algo mas lenta)'")),
    "telemetry": ("rendimiento", "Reducir telemetria", "Desactiva el servicio DiagTrack que envia datos de uso a Microsoft en segundo plano.", "rapido",
        ps("Stop-Service DiagTrack -Force -EA 0; Set-Service DiagTrack -StartupType Disabled; 'Telemetria desactivada'")),
    "trim": ("rendimiento", "Optimizar discos", "Ejecuta TRIM en SSD o desfragmenta en HDD para acelerar lectura y escritura.", "medio",
        ps("Get-Volume | ?{$_.DriveLetter -and $_.DriveType -eq 'Fixed'} | %{Optimize-Volume -DriveLetter $_.DriveLetter -Verbose 4>&1}")),
    "dns": ("red", "Limpiar cache DNS", "Borra la cache de direcciones web; soluciona paginas que no cargan.", "rapido", ["ipconfig", "/flushdns"]),
    "net": ("red", "Reset de red completo", "Reinicia Winsock y la pila TCP/IP. Arregla internet lento o sin conexion. Requiere reiniciar.", "medio",
        ps("netsh winsock reset; netsh int ip reset; ipconfig /release; ipconfig /renew; 'Red reiniciada (reinicie la PC)'")),
    "ping": ("red", "Prueba de conexion", "Mide la latencia hacia Google y Cloudflare para verificar la calidad de internet.", "rapido",
        ps("foreach($h in '8.8.8.8','1.1.1.1'){$r=Test-Connection $h -Count 4 -EA 0;if($r){\"$h -> promedio $([int]($r|Measure-Object -Property ResponseTime -Average).Average) ms\"}else{\"$h -> sin respuesta\"}}")),
    "restore": ("reparacion", "Punto de restauracion", "Crea una copia de seguridad de la configuracion para poder revertir cambios.", "medio",
        ps("Enable-ComputerRestore -Drive 'C:\\' -EA 0; Set-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\SystemRestore' SystemRestorePointCreationFrequency 0 -Type DWord -EA 0; Checkpoint-Computer -Description 'NEMI OPTIMIZER' -RestorePointType MODIFY_SETTINGS; 'Punto de restauracion creado'")),
    "sfc": ("reparacion", "Reparar archivos (SFC)", "Escanea y repara archivos dañados de Windows. Tarda 10-20 minutos.", "lento", ["sfc", "/scannow"]),
    "dism": ("reparacion", "Reparar imagen (DISM)", "Repara la imagen de Windows descargando archivos sanos. Tarda 10-30 minutos.", "lento",
        ["DISM", "/Online", "/Cleanup-Image", "/RestoreHealth"]),
    "chkdsk": ("reparacion", "Revisar disco", "Analiza el disco C: en busca de errores del sistema de archivos (solo lectura).", "medio", ["chkdsk", "C:", "/scan"]),
    "startup": ("diagnostico", "Programas de inicio", "Lista los programas que arrancan con Windows y retrasan el encendido.", "rapido",
        ps("Get-CimInstance Win32_StartupCommand | Select Name,Location | Format-Table -AutoSize | Out-String -Width 200")),
    "heavy": ("diagnostico", "Procesos pesados", "Muestra los 15 procesos que mas memoria RAM consumen ahora mismo.", "rapido",
        ps("Get-Process | Sort WS -Desc | Select -First 15 Name,@{n='RAM MB';e={[int]($_.WS/1MB)}} | Format-Table -AutoSize | Out-String")),
    "disk": ("diagnostico", "Salud de discos", "Muestra el tipo de disco (SSD/HDD) y su estado de salud SMART.", "rapido",
        ps("Get-PhysicalDisk | Select FriendlyName,MediaType,HealthStatus,@{n='GB';e={[int]($_.Size/1GB)}} | Format-Table -AutoSize | Out-String")),
    "battery": ("diagnostico", "Informe de bateria", "Genera un informe HTML del desgaste de bateria (laptops) en la carpeta logs.", "rapido",
        ps(f"powercfg /batteryreport /output '{os.path.join(LOGS, 'bateria.html')}'")),
    "w11check": ("diagnostico", "Compatibilidad Windows 11", "Verifica TPM 2.0, Secure Boot, RAM y espacio libre requeridos para instalar Windows 11.", "rapido",
        ps("$t=Get-CimInstance -Namespace root/cimv2/security/microsofttpm -ClassName Win32_Tpm -EA 0;"
           "if($t){\"TPM: presente, version $($t.SpecVersion.Split(',')[0]) $(if($t.SpecVersion -like '2.0*'){'[OK]'}else{'[NO CUMPLE]'})\"}else{'TPM: no detectado [NO CUMPLE]'};"
           "try{$s=Confirm-SecureBootUEFI -EA Stop;\"Secure Boot: $(if($s){'activado [OK]'}else{'desactivado (activelo en BIOS)'})\"}catch{'Secure Boot: no soportado / BIOS Legacy [NO CUMPLE]'};"
           "$r=[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory/1GB,1);\"RAM: $r GB $(if($r -ge 3.8){'[OK]'}else{'[NO CUMPLE min 4 GB]'})\";"
           "$f=[math]::Round((Get-PSDrive C).Free/1GB);\"Espacio libre C: $f GB $(if($f -ge 64){'[OK]'}else{'(recomendado 64 GB)'})\";"
           "\"CPU: $((Get-CimInstance Win32_Processor|select -First 1).Name.Trim())\"")),
    "w11mct": ("usb", "Descargar instalador Windows 11", "Descarga la Media Creation Tool OFICIAL de Microsoft en la carpeta windows11 y la abre. Con ella se crea el USB booteable o se guarda la ISO.", "medio",
        ps(f"$ProgressPreference='SilentlyContinue';$o='{os.path.join(W11, 'MediaCreationTool_Win11.exe')}';"
           f"if(!(Test-Path $o)){{'Descargando desde Microsoft...';Invoke-WebRequest '{MCT_URL}' -OutFile $o -UseBasicParsing}};"
           "$s=(Get-Item $o).Length;\"Archivo: $o ($([math]::Round($s/1MB,1)) MB)\";"
           "$sig=Get-AuthenticodeSignature $o;\"Firma digital: $($sig.SignerCertificate.Subject.Split(',')[0]) - $($sig.Status)\";"
           "if($sig.Status -ne 'Valid'){Remove-Item $o;throw 'Firma no valida, archivo eliminado'};Start-Process $o;'Instalador abierto. Elija: Crear medios -> Unidad flash USB (o Archivo ISO para guardarlo).'")),
    "w11page": ("usb", "Pagina oficial de descarga ISO", "Abre la pagina de Microsoft para descargar la ISO de Windows 11 manualmente (guardela en la carpeta windows11).", "rapido",
        ps("Start-Process 'https://www.microsoft.com/software-download/windows11';'Pagina oficial abierta'")),
    "w11folder": ("usb", "Abrir carpeta windows11", "Abre la carpeta donde se guardan el instalador y la ISO de Windows 11.", "rapido",
        ps(f"Start-Process explorer.exe '{W11}';'Carpeta: {W11}'")),
}
QUICK = ["restore", "temp", "recycle", "dns", "power", "visual", "gamebar", "browser"]

import hashlib, secrets
def _conf():
    try:
        with open(CONF, encoding="utf-8") as f: return json.load(f)
    except Exception: return {}
def _hash(pin, salt): return hashlib.pbkdf2_hmac("sha256", pin.encode(), bytes.fromhex(salt), 200000).hex()

def usb_list():
    q = ("@(Get-Disk|?{$_.BusType -eq 'USB'}|%{$l=(($_|Get-Partition -EA 0|Get-Volume -EA 0|?{$_.DriveLetter}).DriveLetter) -join ',';"
         "[pscustomobject]@{n=$_.Number;name=$_.FriendlyName;gb=[math]::Round($_.Size/1GB,1);letters=$l}})|ConvertTo-Json -Compress")
    try:
        out = subprocess.run(ps(q), capture_output=True, stdin=subprocess.DEVNULL, creationflags=NOWIN, timeout=15).stdout.decode("utf-8", "ignore").strip()
        d = json.loads(out) if out else []
        return d if isinstance(d, list) else [d]
    except Exception: return []

def w11_files():
    try: return [{"name": f, "mb": round(os.path.getsize(os.path.join(W11, f)) / 2**20, 1)} for f in os.listdir(W11)]
    except Exception: return []

def is_admin():
    try: return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception: return False

def run_job(jid, ids):
    job = JOBS[jid]
    for i, aid in enumerate(ids):
        cat, name, _, _, cmd = ACTIONS[aid]
        job["current"] = name
        job["log"].append(f">> [{i+1}/{len(ids)}] {name}...")
        try:
            p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, creationflags=NOWIN)
            for raw in iter(p.stdout.readline, b""):
                line = raw.decode("cp850", "ignore").replace("\x00", "").strip()
                if line: job["log"].append("   " + line[:200])
            p.wait()
            ok = p.returncode == 0
            job["results"][aid] = ok
            job["log"].append("   [OK]" if ok else f"   [AVISO] codigo {p.returncode}" + ("" if is_admin() else " (requiere administrador)"))
        except Exception as e:
            job["results"][aid] = False
            job["log"].append(f"   [ERROR] {e}")
        job["progress"] = int((i + 1) * 100 / len(ids))
    job["log"].append(">> PROCESO TERMINADO.")
    job["current"] = ""
    job["done"] = True
    try:
        with open(os.path.join(LOGS, time.strftime("tarea_%Y%m%d_%H%M%S.txt")), "w", encoding="utf-8") as f:
            f.write("\n".join(job["log"]))
    except Exception: pass

# ---- Metricas en tiempo real (API nativa de Windows, sin PowerShell) ----
from ctypes import wintypes
class MEMSTAT(ctypes.Structure):
    _fields_ = [("dwLength", wintypes.DWORD), ("dwMemoryLoad", wintypes.DWORD), ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong), ("a", ctypes.c_ulonglong), ("b", ctypes.c_ulonglong),
                ("c", ctypes.c_ulonglong), ("d", ctypes.c_ulonglong), ("e", ctypes.c_ulonglong)]
class POWER(ctypes.Structure):
    _fields_ = [("ACLineStatus", ctypes.c_byte), ("BatteryFlag", ctypes.c_byte), ("BatteryLifePercent", ctypes.c_byte),
                ("SystemStatusFlag", ctypes.c_byte), ("BatteryLifeTime", wintypes.DWORD), ("BatteryFullLifeTime", wintypes.DWORD)]
_k32 = ctypes.windll.kernel32
_k32.GetTickCount64.restype = ctypes.c_ulonglong
_cpu_prev = [None]

def _cpu_times():
    i, k, u = wintypes.FILETIME(), wintypes.FILETIME(), wintypes.FILETIME()
    _k32.GetSystemTimes(ctypes.byref(i), ctypes.byref(k), ctypes.byref(u))
    f = lambda t: (t.dwHighDateTime << 32) | t.dwLowDateTime
    return f(i), f(k) + f(u)

def live():
    idle, total = _cpu_times()
    cpu = 0
    if _cpu_prev[0]:
        di, dt = idle - _cpu_prev[0][0], total - _cpu_prev[0][1]
        cpu = round(max(0, min(100, (1 - di / dt) * 100))) if dt else 0
    _cpu_prev[0] = (idle, total)
    m = MEMSTAT(); m.dwLength = ctypes.sizeof(MEMSTAT); _k32.GlobalMemoryStatusEx(ctypes.byref(m))
    p = POWER(); _k32.GetSystemPowerStatus(ctypes.byref(p))
    bat = p.BatteryLifePercent & 0xFF
    d = shutil.disk_usage("C:\\")
    arr = (wintypes.DWORD * 4096)(); needed = wintypes.DWORD()
    ctypes.windll.psapi.EnumProcesses(arr, ctypes.sizeof(arr), ctypes.byref(needed))
    return {
        "load": cpu, "procs": needed.value // 4,
        "ramTotal": round(m.ullTotalPhys / 2**30, 1), "ramFree": round(m.ullAvailPhys / 2**30, 1),
        "diskUsed": round(d.used / 2**30, 1), "diskFree": round(d.free / 2**30, 1),
        "bat": None if bat == 255 or (p.BatteryFlag & 0xFF) == 128 else bat,
        "charging": p.ACLineStatus == 1, "batMin": None if p.BatteryLifeTime == 0xFFFFFFFF else p.BatteryLifeTime // 60,
        "uptime": round(_k32.GetTickCount64() / 3.6e6, 2), "admin": is_admin(), "busy": any(not j["done"] for j in JOBS.values()),
    }

STATIC = {}
def sysinfo():
    if STATIC: return {**STATIC, **live()}
    q = ("$o=Get-CimInstance Win32_OperatingSystem;$c=Get-CimInstance Win32_Processor|select -First 1;"
         "$d=Get-PSDrive C;$v=Get-CimInstance Win32_VideoController;$g=($v|?{$_.Name -notmatch 'Idd|Virtual|Basic|Remote|Mirror'}|select -First 1).Name;if(!$g){$g=($v|select -First 1).Name};"
         "$b=Get-CimInstance Win32_Battery|select -First 1;$cs=Get-CimInstance Win32_ComputerSystem;"
         "$dn=(Get-Partition -DriveLetter C -EA 0).DiskNumber;$pd=Get-PhysicalDisk -EA 0|?{$_.DeviceId -eq \"$dn\"}|select -First 1;"
         "[pscustomobject]@{os=$o.Caption;cpu=$c.Name.Trim();cores=$c.NumberOfLogicalProcessors;load=$c.LoadPercentage;"
         "ramTotal=[math]::Round($o.TotalVisibleMemorySize/1MB,1);ramFree=[math]::Round($o.FreePhysicalMemory/1MB,1);"
         "diskUsed=[math]::Round($d.Used/1GB,1);diskFree=[math]::Round($d.Free/1GB,1);gpu=$g;"
         "uptime=[math]::Round(((Get-Date)-$o.LastBootUpTime).TotalHours,1);procs=(Get-Process).Count;"
         "bat=$b.EstimatedChargeRemaining;charging=($b.BatteryStatus -in 2,6,7,8,9);maker=$cs.Manufacturer;model=$cs.Model;"
         "media=[string]$pd.MediaType;laptop=[bool]$b}|ConvertTo-Json")
    try:
        out = subprocess.run(ps(q), capture_output=True, stdin=subprocess.DEVNULL, creationflags=NOWIN, timeout=20).stdout
        info = json.loads(out.decode("utf-8", "ignore"))
    except Exception:
        info = {"os": platform.platform()}
    STATIC.update({k: info.get(k) for k in ("os", "cpu", "cores", "gpu", "maker", "model", "media", "laptop")})
    STATIC["profile"] = perfil({**STATIC, **live()})
    return {**STATIC, **live()}

def perfil(i):
    """Clasifica el equipo (antiguo / gama media / moderno) y elige las optimizaciones que le convienen.
    Asi la app sirve para PCs de cualquier generacion sin aplicar ajustes que no necesitan."""
    ram, cores = i.get("ramTotal") or 0, i.get("cores") or 0
    hdd = (i.get("media") or "").upper() == "HDD"
    free = i.get("diskFree") or 0
    motivos = []
    if ram and ram < 6: motivos.append(f"Poca memoria RAM ({ram} GB)")
    elif ram and ram < 12: motivos.append(f"Memoria RAM moderada ({ram} GB)")
    if hdd: motivos.append("Disco duro mecanico (HDD)")
    elif (i.get("media") or "").upper() == "SSD": motivos.append("Disco SSD (rapido)")
    if cores and cores <= 4: motivos.append(f"Procesador de {cores} nucleos")
    if free and free < 20: motivos.append(f"Poco espacio libre en C: ({free} GB)")
    if (ram and ram < 6) or (cores and cores <= 2) or (hdd and ram < 12):
        nivel, nombre = "antiguo", "Equipo antiguo"
    elif (ram and ram < 12) or hdd or (cores and cores <= 4):
        nivel, nombre = "medio", "Gama media"
    else:
        nivel, nombre = "moderno", "Equipo moderno"
    rec = ["restore", "temp", "recycle", "browser", "dns", "gamebar", "telemetry"]
    if nivel != "moderno": rec += ["trim"]
    if nivel == "antiguo": rec += ["visual"]
    # Alto rendimiento: en portatiles gasta bateria, solo si el equipo lo necesita
    if not i.get("laptop") or nivel == "antiguo": rec += ["power"]
    if hdd: rec += ["sysmain", "wsearch"]
    if free and free < 20: rec += ["hiber", "wupdate"]
    if nivel == "moderno": motivos.insert(0, "Hardware con buena capacidad: solo se aplican ajustes ligeros")
    return {"level": nivel, "label": nombre, "reasons": motivos, "rec": [a for a in rec if a in ACTIONS]}

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, data, ctype="application/json", code=200):
        body = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(code); self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", len(body)); self.end_headers(); self.wfile.write(body)
    def host_ok(self):
        if self.headers.get("Host") in HOSTS: return True
        self.send({"error": "host no permitido"}, code=403); return False
    def do_GET(self):
        if not self.host_ok(): return
        LAST_PING[0] = time.time()
        path = self.path.split("?")[0]
        if path == "/api/info": return self.send(sysinfo())
        if path == "/api/live": return self.send(live())
        if path == "/api/ping": return self.send({"ok": True})
        if path == "/api/actions":
            return self.send({"cats": CATS, "quick": QUICK, "actions": [
                {"id": k, "cat": v[0], "name": v[1], "desc": v[2], "time": v[3]} for k, v in ACTIONS.items()]})
        if path.startswith("/api/job/"):
            j = JOBS.get(path.split("/")[-1])
            return self.send(j or {"error": "no existe"}, code=200 if j else 404)
        if path == "/api/lock":
            return self.send({"hasPin": "pin" in _conf(), "unlocked": self.headers.get("X-Token") in TOKENS})
        if path == "/api/usb":
            if self.headers.get("X-Token") not in TOKENS: return self.send({"error": "bloqueado"}, code=403)
            return self.send({"drives": usb_list(), "files": w11_files(), "folder": W11})
        f = os.path.normpath(os.path.join(WEB, "index.html" if path == "/" else path.lstrip("/")))
        if f.startswith(WEB) and os.path.isfile(f):
            with open(f, "rb") as fh:
                return self.send(fh.read(), (mimetypes.guess_type(f)[0] or "text/plain") + "; charset=utf-8")
        self.send({"error": "404"}, code=404)
    def do_POST(self):
        # Proteccion CSRF: solo la propia interfaz envia esta cabecera (otra web no puede sin preflight CORS)
        if not self.host_ok(): return
        if self.headers.get("X-OSC") != "1": return self.send({"error": "prohibido"}, code=403)
        try:
            n = min(int(self.headers.get("Content-Length", 0)), 65536)
            body = json.loads(self.rfile.read(n) or b"{}")
            if not isinstance(body, dict): raise ValueError
        except ValueError:
            return self.send({"error": "solicitud invalida"}, code=400)
        if self.path == "/api/openlogs":
            os.startfile(LOGS); return self.send({"ok": True})
        if self.path in ("/api/lock/setup", "/api/lock/unlock"):
            pin, c = str(body.get("pin", "")), _conf()
            if not (4 <= len(pin) <= 12 and pin.isdigit()): return self.send({"error": "El PIN debe tener de 4 a 12 digitos"}, code=400)
            if self.path.endswith("setup"):
                if "pin" in c: return self.send({"error": "Ya existe un PIN"}, code=400)
                salt = secrets.token_hex(16); c.update(pin=_hash(pin, salt), salt=salt)
                with open(CONF, "w", encoding="utf-8") as f: json.dump(c, f)
            elif "pin" not in c or not secrets.compare_digest(_hash(pin, c["salt"]), c["pin"]):
                time.sleep(1); return self.send({"error": "PIN incorrecto"}, code=401)
            t = secrets.token_hex(16); TOKENS.add(t); return self.send({"token": t})
        if self.path == "/api/lock/lock":
            TOKENS.discard(self.headers.get("X-Token")); return self.send({"ok": True})
        if self.path == "/api/run":
            ids = [a for a in body.get("ids", []) if a in ACTIONS]
            if not ids: return self.send({"error": "sin acciones"}, code=400)
            if any(ACTIONS[a][0] == LOCKED_CAT for a in ids) and self.headers.get("X-Token") not in TOKENS:
                return self.send({"error": "Seccion bloqueada: ingrese el PIN"}, code=403)
            jid = uuid.uuid4().hex[:8]
            JOBS[jid] = {"log": [], "progress": 0, "done": False, "current": "", "results": {}, "total": len(ids)}
            threading.Thread(target=run_job, args=(jid, ids), daemon=True).start()
            return self.send({"job": jid})
        self.send({"error": "404"}, code=404)

def open_window(url):
    """Abre la interfaz como ventana de aplicacion (sin barra de navegador)."""
    for exe in [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
                r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]:
        if os.path.exists(exe):
            # Perfil propio del navegador: la ventana usa el icono de la app y no uno guardado en cache
            perfil_nav = os.path.join(os.environ.get("LOCALAPPDATA") or DATA, "NEMI_OPTIMIZER", "navegador")
            subprocess.Popen([exe, f"--app={url}", "--window-size=1280,820", f"--user-data-dir={perfil_nav}",
                              "--no-first-run", "--no-default-browser-check"]); return
    webbrowser.open(url)

def watchdog():
    # Cierra el motor si la ventana lleva 45 s cerrada (exe o portable)
    while True:
        time.sleep(10)
        busy = any(not j["done"] for j in JOBS.values())
        if not busy and time.time() - LAST_PING[0] > 45: os._exit(0)

# Clave de acceso: solo se guarda su huella (SHA-256), nunca la clave en texto
CLAVE_SAL = "nemi-optimizer-v3"
CLAVE_HASH = "9927a5d175b8c221caf26da5946fc74ec1d06eb8b6de19bfd75bcf3f6428ab91"

def clave_valida(c):
    h = hashlib.sha256((CLAVE_SAL + (c or "").strip()).encode()).hexdigest()
    return secrets.compare_digest(h, CLAVE_HASH)

def pedir_clave():
    """La clave llega desde INICIAR.bat (--llave). Si se abre el programa directo, la pide en una ventanita."""
    if "--llave" in sys.argv:
        i = sys.argv.index("--llave")
        if i + 1 < len(sys.argv) and clave_valida(sys.argv[i + 1]): return
    try:
        import tkinter as tk
        from tkinter import simpledialog, messagebox
    except ImportError:
        ctypes.windll.user32.MessageBoxW(None, "Inicie NEMI OPTIMIZER con INICIAR.bat", "NEMI OPTIMIZER", 0x10); sys.exit(1)
    root = tk.Tk(); root.withdraw(); root.attributes("-topmost", True)
    try: root.iconbitmap(os.path.join(SRC_WEB, "icon.ico"))
    except Exception: pass
    for intento in range(3):
        c = simpledialog.askstring("NEMI OPTIMIZER", "Ingrese la clave de acceso:", show="*", parent=root)
        if c is None: sys.exit(0)
        if clave_valida(c): root.destroy(); return
        messagebox.showerror("NEMI OPTIMIZER", f"Clave incorrecta ({intento + 1}/3)", parent=root)
    sys.exit(1)

def elevate():
    """Si no es admin, se relanza a si mismo como Administrador (UAC) y sale."""
    if is_admin() or "--no-elevate" in sys.argv: return
    args = sys.argv[1:] if FROZEN else [os.path.abspath(__file__)] + sys.argv[1:]
    exe = sys.executable
    if not FROZEN and exe.lower().endswith("python.exe") and os.path.exists(exe[:-10] + "pythonw.exe"):
        exe = exe[:-10] + "pythonw.exe"
    r = ctypes.windll.shell32.ShellExecuteW(None, "runas", exe, " ".join(f'"{a}"' for a in args), APP_DIR, 0)
    if r > 32: sys.exit(0)  # si el usuario rechaza UAC, sigue sin admin

if __name__ == "__main__":
    elevate()
    pedir_clave()
    extract_files()
    threading.Thread(target=sysinfo, daemon=True).start()  # precarga datos estaticos
    try:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H)
    except OSError:  # ya esta corriendo: solo abrir ventana
        open_window(f"http://127.0.0.1:{PORT}"); sys.exit(0)
    url = f"http://127.0.0.1:{PORT}"
    print(f"NEMI OPTIMIZER en {url}  Admin: {is_admin()}")
    # Se cierra solo al cerrar la ventana (exe o portable); no en pruebas sin ventana
    if FROZEN or "--portable" in sys.argv: threading.Thread(target=watchdog, daemon=True).start()
    if "--no-browser" not in sys.argv: open_window(url)
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
