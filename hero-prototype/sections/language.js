(() => {
  'use strict';
  // Only copy changes: existing controls, animation state and numeric inputs stay intact.
  const pairs = [
    ['Платежи', 'Payments'], ['Карта Rubin', 'Rubin Card'],
    ['Скачать Rubin в Google Play', 'Get Rubin on Google Play'],
    ['Rubin в соцсетях', 'Rubin on social media'],
    ['Публикации Rubin в Instagram', 'Rubin posts on Instagram'],
    ['Открыть Instagram Rubin', 'Open Rubin on Instagram'],
    ['Instagram принадлежит компании Meta, признанной экстремистской и запрещённой в России.', 'Instagram is owned by Meta, which is designated as extremist and banned in Russia.'],
    ['Закрыть', 'Close'], ['Закрыть меню', 'Close menu'], ['Девушка в наушниках работает за ноутбуком на террасе', 'A woman wearing headphones working on a laptop on a terrace'],
    ['с Rubin', 'with Rubin'], ['Разворот · 21:9', 'Turn · 21:9'],
    ['Меню', 'Menu'], ['Основное меню', 'Main navigation'], ['Rubin — главная', 'Rubin — home'],
    ['Всё для сделки на одном экране', 'Everything you need to trade on one screen'],
    ['Пополняйте, переводите и выводите рядом с заявкой: баланс, маржа и результат позиции', 'Deposit, transfer and withdraw alongside your order: see your balance, margin and position P&L'],
    ['Спокойный', 'A calm'], ['вход в крипту', 'way into crypto'],
    ['Покупайте цифровые доллары за рубли через СБП', 'Buy digital dollars with rubles via SBP'],
    ['Оплачивайте подписки на зарубежные сервисы', 'Pay for subscriptions to international services'],
    ['Узнавайте курс биткоина прямо в чате с AI', 'Check the price of Bitcoin in your AI chat'],
    ['Торгуйте на споте и фьючерсах с одного счёта', 'Trade spot and futures from one account'],
    ['Следите за рынком и сделками с телефона', 'Track the market and your trades on your phone'],
    ['Приостановить смену подзаголовков', 'Pause rotating subtitles'],
    ['Цифровые доллары за рубли, оплата зарубежных сервисов, торговля', 'Digital dollars for rubles, payments for international services, and trading'],
    ['Вариант фотографии', 'Photo variation'], ['Пустыня · Чёрная', 'Desert · Black'], ['Пустыня · Белая', 'Desert · White'],
    ['Море · Чёрная', 'Sea · Black'], ['Море · Белая', 'Sea · White'],
    ['Просматривая сайт, вы принимаете нашу Политику использования файлов cookie', 'By browsing this site, you accept our Cookie Policy'],
    ['Торгуйте через терминал, мобильное приложение или AI-агента', 'Trade through the terminal, mobile app or an AI agent'],
    ['Возможности Rubin', 'Rubin features'], ['Топовые пары', 'Top trading pairs'], ['Плечо до 5х', 'Up to 5× leverage'], ['Пополнение по СБП', 'Deposits via SBP'],
    ['Терминал Rubin', 'Rubin terminal'], ['AI-АГЕНТ', 'AI AGENT'], ['СЕТЬ RUBIN', 'RUBIN NETWORK'], ['СВОЯ БИРЖА', 'YOUR EXCHANGE'], ['Ваш бизнес', 'Your business'], ['Технологии Rubin', 'Rubin technology'],
    ['Основное', 'Main navigation'], ['Терминал', 'Terminal'], ['AI-агент', 'AI agent'], ['Доход', 'Earn'], ['О нас пишут', 'In the press'], ['Сеть Rubin', 'Rubin network'], ['Надёжность', 'Infrastructure'], ['Своя биржа', 'Your exchange'],
    ['Цветовая тема', 'Color theme'], ['Системная тема', 'System theme'], ['Как в системе', 'Use system theme'], ['Светлая тема', 'Light theme'], ['Тёмная тема', 'Dark theme'], ['Начать торговлю', 'Start trading'],
    ['Perp DEX-биржа на собственном L1', 'A perp DEX on its own L1'], ['Топовые пары, плечо до 5х и пополнение через СБП', 'Top pairs, up to 5× leverage and deposits via SBP'],
    ['Всё для сделки — на одном экране 03', 'Everything you need to trade, on one screen'], ['Всё для сделки — на одном экране', 'Everything you need to trade, on one screen'],
    ['Маржинальная торговля', 'Margin trading'], ['Плечо до 5× на кросс-марже: свободные средства обеспечивают все открытые позиции', 'Up to 5× leverage on cross margin: available funds back all open positions'],
    ['Окно настройки плеча в терминале Rubin', 'Leverage settings in the Rubin terminal'], ['Единый счёт', 'One account'], ['Спот и перпы: торгуйте спотом и бессрочными контрактами с одного счёта', 'Spot and perps: trade spot and perpetual futures from one account'], ['Список рынков спота и перпов в терминале Rubin', 'Spot and perpetual markets in the Rubin terminal'],
    ['Управление сделкой', 'Trade management'], ['Заявки под вашу стратегию: рыночные и лимитные, стоп-лосс и тейк-профит — в одном терминале', 'Orders for your strategy: market and limit orders, stop loss and take profit in one terminal'], ['Стакан и панель заявок в терминале Rubin', 'Order book and order panel in the Rubin terminal'],
    ['Контекст рынка', 'Market context'], ['Следите за новостями рядом со стаканом и графиком', 'Follow the news alongside the order book and chart'], ['Лента новостей в терминале Rubin', 'News feed in the Rubin terminal'], ['Прямой эфир', 'Live broadcasts'], ['Смотрите деловые телеканалы Rubin TV прямо в торговом терминале', 'Watch Rubin TV business channels right in the trading terminal'], ['Деловой телеканал в терминале Rubin', 'Business TV in the Rubin terminal'],
    ['Торговля, покупка', 'Trading, purchases'], ['и оплата — всё', 'and payments — all'], ['в одном чате', 'in one chat'], ['Спросите цену, проверьте позиции и поставьте заявку', 'Ask the price, check your positions and place an order'], ['Подключите ChatGPT, Claude или Grok к счёту Rubin. Агент видит рынок и действует в заданных вами лимитах', 'Connect ChatGPT, Claude or Grok to your Rubin account. The agent sees the market and acts within the limits you set'], ['подключить grok', 'Connect Grok'], ['подключить claude', 'Connect Claude'], ['подключить chatgpt', 'Connect ChatGPT'],
    ['закрыть', 'Close'], ['Подключение ChatGPT к Rubin', 'Connect ChatGPT to Rubin'], ['Подключение Claude к Rubin', 'Connect Claude to Rubin'], ['Подключение Grok к Rubin', 'Connect Grok to Rubin'],
    ['Скопируйте адрес MCP-сервера Rubin', 'Copy the Rubin MCP server URL'], ['Скопировать адрес MCP-сервера', 'Copy the MCP server URL'], ['Скопировано', 'Copied'],
    ['В веб-версии ChatGPT откройте Settings → Security and login и включите Developer mode. В мобильном приложении этого режима нет.', 'On ChatGPT web, open Settings → Security and login and turn on Developer mode. It is not available in the mobile app.'],
    ['В разделе Plugins выберите Browse plugins, нажмите + и New Plugin. Название — «Rubin Mainnet», Server URL — адрес из шага 1, Authentication — OAuth.', 'In Plugins, choose Browse plugins, press + and New Plugin. Name it “Rubin Mainnet”, paste the URL from step 1 as the Server URL and set Authentication to OAuth.'],
    ['Сохраните плагин, подключите его, войдите на бирже Rubin и получите торговый ключ.', 'Save the plugin, connect it, sign in to the Rubin exchange and get a trading key.'],
    ['Откройте Claude — коннектор Rubin откроется уже заполненным, останется нажать Add. Перед этим войдите в Claude в этом браузере.', 'Open Claude: the Rubin connector arrives pre-filled, just press Add. Sign in to Claude in this browser first.'],
    ['Если окно не появилось, добавьте коннектор вручную: Customize → Connectors → Add custom connector. Название — «Rubin Mainnet», адрес — из шага 1.', 'If the window does not appear, add it manually: Customize → Connectors → Add custom connector. Name it “Rubin Mainnet” and paste the URL from step 1.'],
    ['Нажмите Connect у коннектора Rubin Mainnet, войдите на бирже Rubin и получите торговый ключ.', 'Press Connect next to Rubin Mainnet, sign in to the Rubin exchange and get a trading key.'],
    ['Откройте в Grok раздел Skills and Connectors, выберите New Connector, затем Custom.', 'Open Skills and Connectors in Grok, choose New Connector, then Custom.'],
    ['Название — «Rubin Mainnet», в Server URL вставьте адрес из шага 1 и нажмите Add Connector.', 'Name it “Rubin Mainnet”, paste the URL from step 1 into Server URL and press Add Connector.'],
    ['Войдите на бирже Rubin в окне, которое откроет Grok, и получите торговый ключ.', 'Sign in to the Rubin exchange in the window Grok opens and get a trading key.'],
    ['открыть настройки chatgpt', 'Open ChatGPT settings'], ['открыть настройки claude', 'Open Claude settings'], ['открыть настройки grok', 'Open Grok settings'],
    ['До первой сделки задайте агенту лимиты риска и начните с доступа только к чтению.', 'Before the first trade, set risk limits for the agent and start with read-only access.'], ['Подробная инструкция', 'Step-by-step guide'], ['Проще сказать,', 'Just say it'], ['чем нажать', 'Your agent handles it'], ['Управляйте сделками в Rubin', 'Manage your trades on Rubin'], ['через привычного AI-ассистента.', 'with your familiar AI assistant.'], ['Подключить агента', 'Connect your agent'], ['Ваши решения — технологии Rubin.', 'Your decisions. Rubin technology.'],
    ['Возможности агента', 'Agent features'], ['Модели', 'Models'], ['Рынок', 'Market'], ['Мои позиции', 'My positions'], ['Ордер', 'Order'], ['✦ AI-агент Rubin', '✦ Rubin AI agent'], ['Пример данных', 'Sample data'], ['Демонстрация диалога', 'Sample conversation'], ['Агент управляет ордерами, но не может выводить средства.', 'The agent can manage orders but cannot withdraw funds.'],
    ['Что сейчас с ETH?', 'How is ETH doing?'], ['Проверяю цену и данные рынка', 'Checking the price and market data'], ['Обзор рынка', 'Market overview'], ['За 24 часа', '24h change'], ['Объём за 24 часа', '24h volume'], ['1,2 млн USD', '1.2M USD'], ['Покажи мои открытые позиции', 'Show my open positions'], ['Проверяю позиции и текущий результат', 'Checking positions and current P&L'], ['Открытые позиции', 'Open positions'], ['2 позиции', '2 positions'], ['Лонг · 3×', 'Long · 3×'], ['Шорт · 2×', 'Short · 2×'], ['Текущий результат', 'Current P&L'], ['Поставь лимитную заявку на покупку ETH на 100 USD по цене 2 500', 'Place a limit order to buy 100 USD of ETH at 2,500'], ['Анализирую параметры и рассчитываю размер позиции', 'Checking parameters and calculating position size'], ['Лимитная покупка', 'Limit buy'], ['Сумма', 'Amount'], ['Цена', 'Price'], ['Ордер отправлен', 'Order submitted'], ['Ожидает исполнения', 'Awaiting execution'],
    ['Платежи и', 'Payments and'], ['торговля в RUBIN', 'trading on RUBIN'],
    ['Карта для платежей', 'A card for payments'], ['за рубежом', 'abroad'],
    ['Выпустите виртуальную карту за 2 минуты. Оплачивайте подписки и повседневные покупки за границей', 'Issue a virtual card in 2 minutes. Pay for subscriptions and everyday purchases abroad'],
    ['подробнее о карте', 'About the card'], ['Торговля с кошелька', 'Trade from a wallet'],
    ['Подключите свой криптокошелёк или создайте новый по электронной почте. Ключи остаются у вас', 'Connect your crypto wallet or create one with email. The keys stay with you'],
    ['Пополнение через СБП', 'Top up via SBP'],
    ['Покупайте цифровые доллары за рубли через приложение своего банка и пополняйте карту или торговый счёт', 'Buy digital dollars with rubles in your bank app and fund your card or trading account'],
    ['пополнить рублями', 'Top up with rubles'],
    ['Rubin на телефоне', 'Rubin on your phone'], ['Всё под рукой', 'Everything at hand'], ['скачать для android', 'Download for Android'], ['QR-код для скачивания приложения Rubin в Google Play', 'QR code to download the Rubin app on Google Play'],
    ['Покупка USDC за рубли', 'Buy USDC with rubles'], ['Торговля с плечом бессрочными фьючерсами', 'Leveraged perpetual futures'], ['График, стакан и ваши позиции на одном экране', 'Chart, order book and your positions on one screen'], ['Доступ к Vault', 'Vault access'], ['Приложения для iOS выпустим позже.', 'The iOS app is coming later.'], ['Следите за', 'Follow the'], ['обновлениями', 'updates'], ['Экран торговли BTC в приложении Rubin', 'BTC trading screen in the Rubin app'],
    ['Зарабатывайте', 'Earn'], ['вместе с Rubin', 'with Rubin'], ['Предоставляйте USDC для биржевой ликвидности', 'Provide USDC for exchange liquidity'], ['и получайте свою долю результата', 'and receive your share of the results'], ['Рассчитайте результат', 'Calculate your results'], ['Сумма для расчёта в USDC, от 100 до 50 000', 'Amount in USDC, from 100 to 50,000'], ['Изменить сумму', 'Adjust amount'], ['Результат за 3 месяца', 'Result over 3 months'], ['На основе примера участника:', 'Based on a participant example:'], ['+21,9% за 3 месяца.', '+21.9% over 3 months.'], ['Не прогноз. Доходность меняется, возможны убытки.', 'Not a forecast. Returns vary and losses are possible.'], ['Доход от работы биржи', 'Earn from exchange activity'], ['Источники результата', 'Sources of returns'], ['Маркет-мейкинг', 'Market making'], ['Комиссии', 'Fees'], ['Начало и итог', 'Start and finish'], ['Сумма через 3 месяца', 'Amount after 3 months'], ['В начале', 'At the start'], ['Через 3 месяца', 'After 3 months'], ['Исторический пример. Показаны только начало и итог периода.', 'Historical example. Only the start and end of the period are shown.'], ['Исторический пример.', 'Historical example.'], ['Показаны только начало и итог периода.', 'Only the start and end of the period are shown.'], ['Всё видно в сети', 'Visible on-chain'], ['Позиции и история операций открыты.', 'Positions and transaction history are public.'], ['Позиции и история операций открыты. Сверить их может любой: они записаны в сети, и код работает для всех одинаково', 'Positions and transaction history are public. Anyone can check them: they are recorded on-chain, and the code works the same for everyone'], ['Посмотрите подробные условия', 'See the detailed terms'], ['От 100 USDC', 'From 100 USDC'], ['Доля результата считается от переведённой суммы', 'Your share of the result is based on the amount you transfer'], ['Посмотреть данные волта', 'View vault data'], ['Начните с USDC', 'Start with USDC'], ['Посмотрите условия участия.', 'Explore the participation terms.'], ['Перейти в волт', 'Open the vault'],
    ['Предыдущая публикация', 'Previous article'], ['Следующая публикация', 'Next article'], ['Публикации о Rubin', 'Articles about Rubin'], ['Rubin: зачем команда запустила собственный блокчейн вместо ещё одной криптобиржи', 'Rubin: why the team built its own blockchain instead of another crypto exchange'], ['Об инфраструктуре Rubin и продуктах на её основе', 'Rubin infrastructure and the products built on it'], ['Обзор', 'Overview'], ['14 июля 2026', 'July 14, 2026'], ['Россия строит собственный крипторынок — с брокером, клирингом и депозитарием', 'Russia is building its own crypto market, with a broker, clearing and a depository'], ['Роман Прудников о будущем финансовой инфраструктуры', 'Roman Prudnikov on the future of financial infrastructure'], ['Колонка сооснователя', 'Co-founder’s column'], ['22 сентября 2026', 'September 22, 2026'], ['Как подключить AI-агента к торговле на криптобирже', 'How to connect an AI agent to a crypto exchange'], ['Опыт настройки и подключения агента к Rubin', 'Setting up and connecting an agent to Rubin'], ['Личный опыт', 'Personal experience'], ['19 июля 2026', 'July 19, 2026'], ['Криптовалютная биржа Rubin Trade', 'Rubin Trade crypto exchange'], ['Обзор терминала, торговых инструментов и возможностей платформы', 'An overview of the terminal, trading tools and platform features'], ['Обзор платформы', 'Platform overview'], ['Rubin строит блокчейн-инфраструктуру за пределами криптобиржи', 'Rubin is building blockchain infrastructure beyond a crypto exchange'], ['О собственной сети и технологиях для финансовых продуктов', 'Its own network and technology for financial products'], ['Обзор инфраструктуры', 'Infrastructure overview'], ['6 августа 2026', 'August 6, 2026'],
    ['Своя сеть,', 'Our own network'], ['а не аренда чужой', 'Built from the ground up'], ['Как устроен Rubin', 'How Rubin works'], ['Доступ к бирже', 'Access the exchange'], ['Торгуйте через терминал, мобильное приложение или AI-агента', 'Trade through the terminal, mobile app or an AI agent'], ['Сеть Rubin', 'Rubin network'], ['Здесь сводятся заявки и выполняются расчёты по сделкам', 'Orders are matched and trades are settled here'], ['Связи с другими сетями', 'Connections to other networks'], ['и данными', 'and data'], ['Связи с другими сетями и данными', 'Connections to other networks and data'], ['Ввод и вывод активов, котировки и история операций', 'Deposits, withdrawals, prices and transaction history'], ['Заявки движутся по нитям. Камера раскрывает звезду сети Rubin и её связи с другими сетями.', 'Orders move along threads. The camera reveals the Rubin network star and its connections to other networks.'],
    ['ДЛЯ КОМАНД И БИЗНЕСА', 'FOR TEAMS AND BUSINESSES'], ['Ваша биржа', 'Your exchange'], ['на технологиях Rubin', 'powered by Rubin'], ['Запустите торговую платформу под своим брендом и получайте комиссию с торговли ваших пользователей', 'Launch a trading platform under your brand and earn fees from your users’ trades'], ['Создать свою биржу', 'Build your exchange'], ['Вы', 'You'], ['Ваш бренд, ваши пользователи и комиссия с торговли', 'Your brand, your users and trading fees'], ['Торговый движок, ликвидность и расчёты', 'Trading engine, liquidity and settlement'], ['Пример вашей биржи', 'Preview of your exchange'], ['Демо', 'Demo'], ['Иллюстративный свечной график BTC / USDC', 'Illustrative BTC / USDC candlestick chart'], ['Стакан', 'Order book'], ['Примеры оформления биржи', 'Exchange branding examples'], ['Приостановить смену брендов', 'Pause brand rotation'], ['Продолжить смену брендов', 'Resume brand rotation'],
    ['Вопросы', 'Questions'], ['и ответы', 'and answers'], ['Вопросы и ответы', 'Questions and answers'], ['Что такое Rubin?', 'What is Rubin?'], ['Rubin — децентрализованная биржа на собственном L1-блокчейне. Здесь можно торговать спотом и бессрочными фьючерсами.', 'Rubin is a decentralized exchange on its own L1 blockchain. Trade spot markets and perpetual futures.'], ['Нужен ли криптокошелёк?', 'Do I need a crypto wallet?'], ['Можно подключить свой кошелёк или войти по email. Во втором случае кошелёк создаётся при входе.', 'Connect your own wallet or sign in with email. If you use email, a wallet is created when you sign in.'], ['Как пополнить счёт?', 'How do I fund my account?'], ['Переведите USDC через Ethereum или Arbitrum либо купите криптовалюту за рубли через СБП. Для покупки через СБП потребуется проверка личности.', 'Transfer USDC via Ethereum or Arbitrum, or buy crypto with rubles via SBP, Russia’s Faster Payments System. SBP purchases require identity verification.'], ['Перейти к пополнению', 'Fund your account'], ['Чем можно торговать?', 'What can I trade?'], ['На Rubin доступны спот и бессрочные фьючерсы, включая BTC, ETH, SOL, XRP, SUI и HYPE.', 'Rubin offers spot markets and perpetual futures, including BTC, ETH, SOL, XRP, SUI and HYPE.'], ['Посмотреть рынки', 'View markets'], ['Что умеет AI-агент?', 'What can the AI agent do?'], ['Показывать данные рынка, баланс и позиции, выставлять и отменять ордера по вашим командам.', 'Show market data, balances and positions, and place or cancel orders on your instructions.'], ['Подробнее об агенте', 'Learn about the agent'], ['Можно запустить биржу под своим брендом?', 'Can I launch an exchange under my own brand?'], ['Да. Настройте торговую платформу на инфраструктуре Rubin, подключите свой домен и получайте комиссию с торговли ваших пользователей.', 'Yes. Set up a trading platform on Rubin infrastructure, connect your domain and earn fees from your users’ trades.'], ['Открыть Rubin Builder', 'Open Rubin Builder'], ['Начните торговать', 'Start trading'], ['на Rubin', 'on Rubin'], ['Терминал, приложение и AI-агент — на вашей стороне', 'Terminal, app and AI agent — on your side'],
    ['Rubin — ссылки и сообщество', 'Rubin links and community'], ['Rubin — в начало страницы', 'Rubin — back to top'], ['Perp DEX-биржа', 'A perp DEX'], ['на собственном L1', 'on its own L1'], ['Rubin на телефоне', 'Rubin on mobile'], ['Скачать Rubin для Android в Google Play', 'Download Rubin for Android on Google Play'], ['Скачать для Android', 'Download for Android'], ['Продукт', 'Product'], ['Открыть биржу', 'Open the exchange'], ['Экосистема', 'Ecosystem'], ['Разработчикам', 'Developers'], ['О Rubin', 'About Rubin'], ['В начало страницы', 'Back to top'], ['Язык', 'Language'], ['Язык сайта', 'Website language'], ['Выбор языка', 'Choose language'],
    ['Ошибка загрузки кадров', 'Unable to load frames'], ['Нет кадров. Проверь assets/hero-seq/webp/', 'No frames found. Check assets/hero-seq/webp/']
  ];
  const normalize = value => value.replace(/\s+/g, ' ').trim();
  const dictionary = new Map(pairs);
  const originals = new WeakMap();
  const rolls = new WeakMap();
  const attributes = ['aria-label', 'title', 'alt', 'placeholder'];
  const ignored = 'script,style,code,pre,textarea,input,option,[contenteditable="true"],.ra-composer-text,.ra-morph-text';
  let language = 'ru';
  try { if (localStorage.getItem('rubin-language') === 'en') language = 'en'; } catch (_) { /* Storage may be unavailable. */ }

  const requestedLanguage = new URLSearchParams(location.search).get('lang');
  if (['ru', 'en'].includes(requestedLanguage)) language = requestedLanguage;

  function english(value) {
    const key = normalize(value);
    let translated = dictionary.get(key);
    if (translated === undefined && key.includes(' — открыть публикацию')) {
      const title = key.replace(' — открыть публикацию', '');
      const separator = title.indexOf(': ');
      translated = separator < 0 ? undefined : title.slice(0, separator + 2) + (dictionary.get(title.slice(separator + 2)) || title.slice(separator + 2)) + ' — open article';
    }
    if (translated === undefined && key.startsWith('Пример: ')) {
      translated = key.replace('Пример: ', 'Example: ').replace(' USDC в начале, ', ' USDC at the start, ').replace(' USDC через три месяца', ' USDC after three months').replace('Общая линейная шкала от 0 до ', 'Shared linear scale from 0 to ');
    }
    if (translated === undefined && key.startsWith('Загрузка разворота…')) translated = key.replace('Загрузка разворота…', 'Loading animation…');
    return translated === undefined ? value : value.replace(/\S[\s\S]*\S|\S/, translated);
  }

  function updateValue(node, field, value, write) {
    let entries = originals.get(node);
    if (!entries) originals.set(node, entries = new Map());
    let entry = entries.get(field);
    // Other scripts may replace text or an attribute between translation passes.
    if (!entry || (value !== entry.original && value !== entry.rendered)) entry = { original: value, rendered: value };
    const next = language === 'en' ? english(entry.original) : entry.original;
    entry.rendered = next;
    entries.set(field, entry);
    if (next !== value) write(next);
  }

  function translateRoll(label) {
    let source = rolls.get(label);
    if (!source) {
      const tracks = label.querySelectorAll('.roll__char,.roll__space');
      source = tracks.length ? [...tracks].map(cell => cell.matches('.roll__space') ? ' ' : cell.querySelector('.roll__track > span').textContent).join('') : label.textContent;
      rolls.set(label, source);
    }
    const desired = language === 'en' ? english(source) : source;
    const cells = label.querySelectorAll('.roll__char,.roll__space');
    const current = cells.length ? [...cells].map(cell => cell.matches('.roll__space') ? ' ' : cell.querySelector('.roll__track > span').textContent).join('') : label.textContent;
    if (current === desired) return;
    // Reuse the measured letter spacing used by the header and every CTA.
    if (typeof window.rubinSplitRollLabel === 'function') {
      label.textContent = desired;
      window.rubinSplitRollLabel(label);
      return;
    }
    // Preserve the roll structure if the page is loaded without the hero script.
    const fragment = document.createDocumentFragment();
    [...desired].forEach((char, index) => {
      const cell = document.createElement('span');
      cell.className = char === ' ' ? 'roll__space' : 'roll__char';
      if (char === ' ') cell.textContent = char;
      else {
        const track = document.createElement('span');
        track.className = 'roll__track';
        track.style.setProperty('--i', index);
        for (let i = 0; i < 2; i++) { const copy = document.createElement('span'); copy.textContent = char; track.append(copy); }
        cell.append(track);
      }
      fragment.append(cell);
    });
    label.replaceChildren(fragment);
  }

  function translateQuestion(question) {
    const entry = originals.get(question)?.get('aria-label');
    const original = entry?.original || question.getAttribute('aria-label');
    if (!original) return;
    const value = language === 'en' ? english(original) : original;
    const letters = [...question.children];
    // The animation retains references to these spans. Distribute the translated
    // phrase over the same spans so its original reveal timeline keeps working.
    if (letters.length) letters.forEach((span, index) => {
      const text = value.slice(Math.floor(index * value.length / letters.length), Math.floor((index + 1) * value.length / letters.length));
      if (span.textContent !== text) span.textContent = text;
    });
  }

  // Typing in the agent demo changes text every frame; skip a full page walk for it.
  const observer = new MutationObserver(records => {
    if (records.every(record => (record.target.nodeType === 1 ? record.target : record.target.parentElement)?.closest(ignored))) return;
    translate();
  });
  function translate() {
    observer.disconnect();
    if (document.documentElement.lang !== language) document.documentElement.lang = language;
    document.querySelectorAll('.roll__label').forEach(translateRoll);
    for (const node of document.querySelectorAll(attributes.map(name => `[${name}]`).join(','))) {
      for (const field of attributes) if (node.hasAttribute(field)) updateValue(node, field, node.getAttribute(field), value => node.setAttribute(field, value));
    }
    document.querySelectorAll('.ra-question').forEach(translateQuestion);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement || node.parentElement.closest(ignored + ',.roll__label,.ra-question')) continue;
      const target = node;
      updateValue(target, 'text', target.nodeValue, value => { target.nodeValue = value; });
    }
    for (const meta of document.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[property="og:title"]')) {
      updateValue(meta, 'content', meta.content, value => { meta.content = value; });
    }
    const locale = document.querySelector('meta[property="og:locale"]');
    if (locale) locale.content = language === 'en' ? 'en_US' : 'ru_RU';
    const select = document.querySelector('#rft-language');
    if (select) select.value = language;
    document.querySelectorAll('#hero-mobile-menu .languages button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.lang === language));
    });
    const badge = document.querySelector('#hero-mobile-menu .play-badge img');
    const src = './assets/app/' + language + '_badge_web_generic.png';
    if (badge && badge.getAttribute('src') !== src) badge.src = src;
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
  }
  function initialize() {
    function changeLanguage(value) {
      language = value === 'en' ? 'en' : 'ru';
      if (requestedLanguage && location.protocol !== 'file:') {
        const url = new URL(location.href);
        url.searchParams.set('lang', language);
        history.replaceState(null, '', url);
      }
      try { localStorage.setItem('rubin-language', language); } catch (_) { /* Current page still switches. */ }
      translate();
      window.dispatchEvent(new CustomEvent('rubin:languagechange', { detail: { language } }));
      window.dispatchEvent(new Event('resize'));
    }
    document.getElementById('rft-language')?.addEventListener('change', event => changeLanguage(event.target.value));
    document.querySelectorAll('#hero-mobile-menu .languages button').forEach(button => {
      button.addEventListener('click', () => changeLanguage(button.lang));
    });
    window.addEventListener('storage', event => {
      if (event.key !== 'rubin-language') return;
      language = event.newValue === 'en' ? 'en' : 'ru';
      translate();
    });
    translate();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
