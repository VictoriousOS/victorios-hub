// The About VictoriOS section: what VictoriOS adds to Kubuntu, and where each part comes
// from. "Made for VictoriOS" parts are its own projects (each a package in the VictoriOS apt
// repository, so the hub can say which version is installed); the community parts are the
// projects VictoriOS is built from or packages unmodified, with their authors and licenses.
import type { IconType } from "react-icons";
import {
  FaBoxOpen, FaCompactDisc, FaDesktop, FaFolderOpen, FaGamepad, FaLayerGroup, FaLinux, FaPalette,
  FaPowerOff, FaShieldHalved, FaSliders, FaStar, FaTableColumns, FaWindowMaximize,
} from "react-icons/fa6";

type Text = { name: string; description: string };
type Texts = { en: Text; es: Text; pt: Text; de: Text; fr: Text };

export interface AboutPart {
  id: string;
  icon: IconType;
  /** the Debian package that brings it, when it has its own */
  pkg?: string;
  url: string;
  /** who makes it, and its license (community parts) */
  by?: string;
  license?: string;
  text: Texts;
}

const gh = (repo: string) => `https://github.com/${repo}`;

export const ownParts: AboutPart[] = [
  {
    id: "taskbar", icon: FaTableColumns, pkg: "victorios-taskbar", url: gh("VictoriousOS/victorios-taskbar"),
    text: {
      en: { name: "Taskbar", description: "Windows' taskbar: Start, search, Task View, pinned apps, jump lists, the notification area and the clock with the date." },
      es: { name: "Barra de tareas", description: "La barra de tareas de Windows: Inicio, búsqueda, Vista de tareas, aplicaciones ancladas, listas de accesos directos, el área de notificación y el reloj con la fecha." },
      pt: { name: "Barra de tarefas", description: "A barra de tarefas do Windows: Iniciar, pesquisa, Visão de Tarefas, aplicativos fixados, listas de atalhos, a área de notificação e o relógio com a data." },
      de: { name: "Taskleiste", description: "Die Taskleiste von Windows: Start, Suche, Taskansicht, angeheftete Apps, Sprunglisten, der Infobereich und die Uhr mit Datum." },
      fr: { name: "Barre des tâches", description: "La barre des tâches de Windows : Démarrer, la recherche, l’affichage des tâches, les applications épinglées, les listes de raccourcis, la zone de notification et l’horloge avec la date." },
    },
  },
  {
    id: "startmenu", icon: FaWindowMaximize, pkg: "winnux-startmenu", url: gh("VictoriousOS/victorios-startmenu"),
    text: {
      en: { name: "Start menu", description: "A Start menu like Open-Shell's: the Windows 7 style or the classic one or two columns, with skins, following the theme." },
      es: { name: "Menú Inicio", description: "Un menú Inicio como el de Open-Shell: el estilo de Windows 7 o el clásico de una o dos columnas, con máscaras, según el tema." },
      pt: { name: "Menu Iniciar", description: "Um menu Iniciar como o do Open-Shell: o estilo do Windows 7 ou o clássico de uma ou duas colunas, com skins, conforme o tema." },
      de: { name: "Startmenü", description: "Ein Startmenü wie Open-Shell: im Stil von Windows 7 oder klassisch mit einer oder zwei Spalten, mit Skins, passend zum Design." },
      fr: { name: "Menu Démarrer", description: "Un menu Démarrer comme celui d’Open-Shell : le style Windows 7 ou le classique à une ou deux colonnes, avec des habillages, selon le thème." },
    },
  },
  {
    id: "explorer", icon: FaFolderOpen, pkg: "winnuxexplorer", url: gh("tcgm/WinnuxFileExplorer"),
    text: {
      en: { name: "File Explorer", description: "Winnux Explorer, the default file manager: folders, the Start menu's places and the taskbar's File Explorer open in it. Dolphin stays installed." },
      es: { name: "Explorador de archivos", description: "Winnux Explorer, el administrador de archivos predeterminado: las carpetas, los lugares del menú Inicio y el Explorador de la barra de tareas se abren en él. Dolphin sigue instalado." },
      pt: { name: "Explorador de Arquivos", description: "Winnux Explorer, o gerenciador de arquivos padrão: pastas, os locais do menu Iniciar e o Explorador da barra de tarefas abrem nele. O Dolphin continua instalado." },
      de: { name: "Datei-Explorer", description: "Winnux Explorer, der Standard-Dateimanager: Ordner, die Orte im Startmenü und der Explorer in der Taskleiste öffnen sich darin. Dolphin bleibt installiert." },
      fr: { name: "Explorateur de fichiers", description: "Winnux Explorer, le gestionnaire de fichiers par défaut : les dossiers, les emplacements du menu Démarrer et l’Explorateur de la barre des tâches s’y ouvrent. Dolphin reste installé." },
    },
  },
  {
    id: "controlpanel", icon: FaSliders, pkg: "victorios-controlpanel", url: gh("VictoriousOS/victorios-controlpanel"),
    text: {
      en: { name: "Control Panel", description: "Windows 7's Control Panel: categories, large or small icons, search, and settings dialogs with OK, Cancel and Apply that change the real KDE settings." },
      es: { name: "Panel de control", description: "El Panel de control de Windows 7: categorías, iconos grandes o pequeños, búsqueda y cuadros de configuración con Aceptar, Cancelar y Aplicar que cambian la configuración real de KDE." },
      pt: { name: "Painel de Controle", description: "O Painel de Controle do Windows 7: categorias, ícones grandes ou pequenos, pesquisa e caixas de configuração com OK, Cancelar e Aplicar que mudam as configurações reais do KDE." },
      de: { name: "Systemsteuerung", description: "Die Systemsteuerung von Windows 7: Kategorien, große oder kleine Symbole, Suche und Einstellungsdialoge mit OK, Abbrechen und Übernehmen, die die echten KDE-Einstellungen ändern." },
      fr: { name: "Panneau de configuration", description: "Le Panneau de configuration de Windows 7 : catégories, grandes ou petites icônes, recherche et boîtes de réglages avec OK, Annuler et Appliquer qui modifient les vrais paramètres de KDE." },
    },
  },
  {
    id: "uac", icon: FaShieldHalved, pkg: "vic-uac", url: gh("VictoriousOS/vic-uac"),
    text: {
      en: { name: "User Account Control", description: "Click Yes to install software or change settings, instead of typing your password each time. A stricter level asks for the password again." },
      es: { name: "Control de cuentas de usuario", description: "Haz clic en Sí para instalar software o cambiar la configuración, en lugar de escribir tu contraseña cada vez. Un nivel más estricto vuelve a pedirla." },
      pt: { name: "Controle de Conta de Usuário", description: "Clique em Sim para instalar programas ou mudar configurações, em vez de digitar sua senha toda vez. Um nível mais rigoroso volta a pedi-la." },
      de: { name: "Benutzerkontensteuerung", description: "Klicke auf Ja, um Software zu installieren oder Einstellungen zu ändern, statt jedes Mal dein Passwort einzugeben. Eine strengere Stufe fragt wieder nach dem Passwort." },
      fr: { name: "Contrôle de compte d’utilisateur", description: "Cliquez sur Oui pour installer un logiciel ou modifier un réglage, au lieu de taper votre mot de passe à chaque fois. Un niveau plus strict le redemande." },
    },
  },
  {
    id: "hub", icon: FaStar, pkg: "victorios-hub", url: gh("VictoriousOS/victorios-hub"),
    text: {
      en: { name: "VictoriOS Hub", description: "This app: turn VictoriOS features on or off, and switch themes." },
      es: { name: "VictoriOS Hub", description: "Esta aplicación: activa o desactiva características de VictoriOS y cambia de tema." },
      pt: { name: "VictoriOS Hub", description: "Este aplicativo: ative ou desative recursos do VictoriOS e troque de tema." },
      de: { name: "VictoriOS Hub", description: "Diese App: VictoriOS-Features ein- oder ausschalten und das Design wechseln." },
      fr: { name: "VictoriOS Hub", description: "Cette application : activer ou désactiver des fonctionnalités de VictoriOS et changer de thème." },
    },
  },
  {
    id: "features", icon: FaLayerGroup, pkg: "victorios-features", url: gh("VictoriousOS/victorios"),
    text: {
      en: { name: "Optional features", description: "What turns features on and off for the hub and the installer's Features page: games, drivers, Windows programs, Android apps. Features that need the internet wait until it's there." },
      es: { name: "Características opcionales", description: "Lo que activa y desactiva las características para el Hub y la página Características del instalador: juegos, controladores, programas de Windows, aplicaciones de Android. Las que necesitan internet esperan a que haya conexión." },
      pt: { name: "Recursos opcionais", description: "O que ativa e desativa recursos para o Hub e a página Recursos do instalador: jogos, drivers, programas do Windows, aplicativos Android. Os que precisam de internet esperam até haver conexão." },
      de: { name: "Optionale Features", description: "Was Features für den Hub und die Seite „Features“ des Installers ein- und ausschaltet: Spiele, Treiber, Windows-Programme, Android-Apps. Was Internet braucht, wartet, bis es da ist." },
      fr: { name: "Fonctionnalités facultatives", description: "Ce qui active et désactive les fonctionnalités pour le Hub et la page Fonctionnalités de l’installateur : jeux, pilotes, programmes Windows, applications Android. Celles qui ont besoin d’internet attendent la connexion." },
    },
  },
  {
    id: "themes", icon: FaPalette, pkg: "victorios-themes", url: gh("VictoriousOS/victorios"),
    text: {
      en: { name: "Victorious themes and boot screen", description: "Victorious Ten, Eleven, 7, 98 and 95 with their dark versions, the community themes they're built from, the login and startup screens, and the boot and shutdown screen." },
      es: { name: "Temas Victorious y pantalla de arranque", description: "Victorious Ten, Eleven, 7, 98 y 95 con sus versiones oscuras, los temas de la comunidad en los que se basan, las pantallas de inicio de sesión y de inicio, y la pantalla de arranque y apagado." },
      pt: { name: "Temas Victorious e tela de inicialização", description: "Victorious Ten, Eleven, 7, 98 e 95 com suas versões escuras, os temas da comunidade em que se baseiam, as telas de login e de abertura, e a tela de inicialização e desligamento." },
      de: { name: "Victorious-Designs und Startbildschirm", description: "Victorious Ten, Eleven, 7, 98 und 95 mit dunklen Varianten, die Community-Designs, auf denen sie beruhen, Anmelde- und Startbildschirm sowie der Boot- und Herunterfahrbildschirm." },
      fr: { name: "Thèmes Victorious et écran de démarrage", description: "Victorious Ten, Eleven, 7, 98 et 95 avec leurs versions sombres, les thèmes de la communauté dont ils sont issus, les écrans de connexion et de démarrage, et l’écran d’amorçage et d’arrêt." },
    },
  },
  {
    id: "installer", icon: FaCompactDisc, pkg: "kubuntu-installer-prompt", url: gh("VictoriousOS/victorios-installer-prompt"),
    text: {
      en: { name: "Try or install", description: "The live session's Try VictoriOS / Install VictoriOS window, and the installer's VictoriOS look and Features page." },
      es: { name: "Probar o instalar", description: "La ventana Probar VictoriOS / Instalar VictoriOS de la sesión en vivo, y el aspecto VictoriOS y la página Características del instalador." },
      pt: { name: "Experimentar ou instalar", description: "A janela Experimentar VictoriOS / Instalar VictoriOS da sessão live, e o visual VictoriOS e a página Recursos do instalador." },
      de: { name: "Testen oder installieren", description: "Das Fenster „VictoriOS testen / VictoriOS installieren“ der Live-Sitzung sowie das VictoriOS-Aussehen und die Seite „Features“ des Installers." },
      fr: { name: "Essayer ou installer", description: "La fenêtre Essayer VictoriOS / Installer VictoriOS de la session live, ainsi que l’apparence VictoriOS et la page Fonctionnalités de l’installateur." },
    },
  },
  {
    id: "software", icon: FaBoxOpen, url: gh("VictoriousOS/victorios"),
    text: {
      en: { name: "Software sources", description: "Firefox and Thunderbird as real .deb packages instead of snaps, Flatpak with Flathub in Discover, and Waterfox as the browser. Snaps still work." },
      es: { name: "Fuentes de software", description: "Firefox y Thunderbird como paquetes .deb reales en lugar de snaps, Flatpak con Flathub en Discover, y Waterfox como navegador. Los snaps siguen funcionando." },
      pt: { name: "Fontes de software", description: "Firefox e Thunderbird como pacotes .deb de verdade em vez de snaps, Flatpak com o Flathub no Discover, e o Waterfox como navegador. Os snaps continuam funcionando." },
      de: { name: "Softwarequellen", description: "Firefox und Thunderbird als echte .deb-Pakete statt Snaps, Flatpak mit Flathub in Discover und Waterfox als Browser. Snaps funktionieren weiterhin." },
      fr: { name: "Sources de logiciels", description: "Firefox et Thunderbird en vrais paquets .deb au lieu de snaps, Flatpak avec Flathub dans Discover, et Waterfox comme navigateur. Les snaps fonctionnent toujours." },
    },
  },
];

export const communityParts: AboutPart[] = [
  {
    id: "kubuntu", icon: FaLinux, url: "https://kubuntu.org", by: "Kubuntu, KDE and Ubuntu", license: "GPL and others",
    text: {
      en: { name: "Kubuntu 26.04 LTS and KDE Plasma", description: "The system VictoriOS is built on: Ubuntu's packages and updates, and the Plasma desktop. Updates keep coming from Ubuntu." },
      es: { name: "Kubuntu 26.04 LTS y KDE Plasma", description: "El sistema sobre el que se construye VictoriOS: los paquetes y actualizaciones de Ubuntu, y el escritorio Plasma. Las actualizaciones siguen llegando de Ubuntu." },
      pt: { name: "Kubuntu 26.04 LTS e KDE Plasma", description: "O sistema sobre o qual o VictoriOS é feito: os pacotes e atualizações do Ubuntu e o desktop Plasma. As atualizações continuam vindo do Ubuntu." },
      de: { name: "Kubuntu 26.04 LTS und KDE Plasma", description: "Das System, auf dem VictoriOS aufbaut: Ubuntus Pakete und Updates sowie der Plasma-Desktop. Updates kommen weiterhin von Ubuntu." },
      fr: { name: "Kubuntu 26.04 LTS et KDE Plasma", description: "Le système sur lequel VictoriOS est construit : les paquets et mises à jour d’Ubuntu, et le bureau Plasma. Les mises à jour viennent toujours d’Ubuntu." },
    },
  },
  {
    id: "yeyushengfan258", icon: FaDesktop, url: gh("yeyushengfan258"), by: "yeyushengfan258", license: "GPL-3.0",
    text: {
      en: { name: "We10XOS, Win11OS and Win7OS", description: "The Plasma themes, icons and cursors Victorious Ten, Eleven and 7 are built from." },
      es: { name: "We10XOS, Win11OS y Win7OS", description: "Los temas de Plasma, iconos y cursores en los que se basan Victorious Ten, Eleven y 7." },
      pt: { name: "We10XOS, Win11OS e Win7OS", description: "Os temas do Plasma, ícones e cursores em que o Victorious Ten, Eleven e 7 se baseiam." },
      de: { name: "We10XOS, Win11OS und Win7OS", description: "Die Plasma-Designs, Symbole und Mauszeiger, auf denen Victorious Ten, Eleven und 7 beruhen." },
      fr: { name: "We10XOS, Win11OS et Win7OS", description: "Les thèmes Plasma, icônes et curseurs dont sont issus Victorious Ten, Eleven et 7." },
    },
  },
  {
    id: "die4ever", icon: FaWindowMaximize, url: gh("Die4Ever/KDE-Windows-98-Theme"), by: "Die4Ever", license: "GPL-3.0",
    text: {
      en: { name: "Windows 95/98/ME themes", description: "The window frames, colors and global themes behind Victorious 98 and 95." },
      es: { name: "Temas Windows 95/98/ME", description: "Los marcos de ventana, colores y temas globales detrás de Victorious 98 y 95." },
      pt: { name: "Temas Windows 95/98/ME", description: "As molduras de janela, cores e temas globais por trás do Victorious 98 e 95." },
      de: { name: "Windows-95/98/ME-Designs", description: "Die Fensterrahmen, Farben und globalen Designs hinter Victorious 98 und 95." },
      fr: { name: "Thèmes Windows 95/98/ME", description: "Les cadres de fenêtre, couleurs et thèmes globaux derrière Victorious 98 et 95." },
    },
  },
  {
    id: "chicago95", icon: FaPowerOff, url: gh("grassmunk/Chicago95"), by: "grassmunk", license: "GPL-3.0 / MIT",
    text: {
      en: { name: "Chicago95", description: "The icons, cursors and login screen of Victorious 98 and 95." },
      es: { name: "Chicago95", description: "Los iconos, cursores y la pantalla de inicio de sesión de Victorious 98 y 95." },
      pt: { name: "Chicago95", description: "Os ícones, cursores e a tela de login do Victorious 98 e 95." },
      de: { name: "Chicago95", description: "Die Symbole, Mauszeiger und der Anmeldebildschirm von Victorious 98 und 95." },
      fr: { name: "Chicago95", description: "Les icônes, curseurs et l’écran de connexion de Victorious 98 et 95." },
    },
  },
  {
    id: "reactionary", icon: FaPalette, url: "https://www.opencode.net/phob1an/reactionary", by: "phob1an", license: "GPL-2.0+",
    text: {
      en: { name: "Reactionary", description: "The classic grey Plasma style of Victorious 98 and 95." },
      es: { name: "Reactionary", description: "El estilo de Plasma gris clásico de Victorious 98 y 95." },
      pt: { name: "Reactionary", description: "O estilo cinza clássico do Plasma do Victorious 98 e 95." },
      de: { name: "Reactionary", description: "Der klassische graue Plasma-Stil von Victorious 98 und 95." },
      fr: { name: "Reactionary", description: "Le style Plasma gris classique de Victorious 98 et 95." },
    },
  },
  {
    id: "filesurfer", icon: FaFolderOpen, url: gh("JANECEA/FileSurfer"), by: "JANECEA", license: "GPL-3.0",
    text: {
      en: { name: "FileSurfer", description: "The file explorer Winnux Explorer is forked from." },
      es: { name: "FileSurfer", description: "El explorador de archivos del que deriva Winnux Explorer." },
      pt: { name: "FileSurfer", description: "O explorador de arquivos do qual o Winnux Explorer deriva." },
      de: { name: "FileSurfer", description: "Der Datei-Explorer, von dem Winnux Explorer abstammt." },
      fr: { name: "FileSurfer", description: "L’explorateur de fichiers dont Winnux Explorer est dérivé." },
    },
  },
  {
    id: "bazzite", icon: FaGamepad, url: "https://bazzite.gg", by: "Universal Blue", license: "Apache-2.0",
    text: {
      en: { name: "Bazzite", description: "The gaming and controller features follow what Bazzite ships, where Ubuntu has it." },
      es: { name: "Bazzite", description: "Las características de juegos y mandos siguen lo que incluye Bazzite, donde Ubuntu lo tiene." },
      pt: { name: "Bazzite", description: "Os recursos de jogos e controles seguem o que o Bazzite traz, onde o Ubuntu tem." },
      de: { name: "Bazzite", description: "Die Spiele- und Controller-Features folgen dem, was Bazzite mitbringt, soweit Ubuntu es hat." },
      fr: { name: "Bazzite", description: "Les fonctionnalités de jeu et de manettes suivent ce que propose Bazzite, quand Ubuntu l’a." },
    },
  },
];
