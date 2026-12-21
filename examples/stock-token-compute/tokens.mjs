/**
 * Robinhood Chain Stock Tokens that Raeto Settle accepts as payment for a Settle invoice.
 *
 * Sources, cross-checked on 2026-12-21 (UTC):
 *   - Robinhood asset registry: https://api.robinhood.com/rhj/assets
 *   - Raeto supported Settle tokens: https://api.raeto.cc/v1/trading (field "tokens")
 *   - Hey Research Stock Token list: https://heyresearch.xyz/stock-tokens
 *
 * Every address below was read on Robinhood Chain (chain id 4663) through
 * https://rpc.mainnet.chain.robinhood.com: symbol(), name() and decimals() match the registry.
 */

export const CHAIN_ID = 4663;
export const RPC_URL = "https://rpc.mainnet.chain.robinhood.com";
export const EXPLORER_URL = "https://robinhoodchain.blockscout.com";

/** USDG, the dollar token that Raeto Settle pays to TensorGrid. */
export const USDG = Object.freeze({
  symbol: "USDG",
  name: "Global Dollar",
  address: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
  decimals: 6,
});

/** TGRD, the TensorGrid token on Robinhood Chain. */
export const TGRD = Object.freeze({
  symbol: "TGRD",
  name: "TensorGrid",
  address: "0x9aa68a205954083361669187e79809b459658c14",
  decimals: 18,
});

/** Stock Tokens accepted by Raeto Settle, sorted by symbol. */
export const STOCK_TOKENS = Object.freeze([
  Object.freeze({ symbol: "AAPL", name: "Apple", address: "0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9", decimals: 18 }),
  Object.freeze({ symbol: "AMC", name: "AMC Entertainment", address: "0x05a3d1Cd21d0C88145E82600E62e7E496e0F222B", decimals: 18 }),
  Object.freeze({ symbol: "AMD", name: "AMD", address: "0x86923f96303D656E4aa86D9d42D1e57ad2023fdC", decimals: 18 }),
  Object.freeze({ symbol: "AMZN", name: "Amazon", address: "0x12f190a9F9d7D37a250758b26824B97CE941bF54", decimals: 18 }),
  Object.freeze({ symbol: "ANT", name: "Anthropic, PBC Class A Common Stock", address: "0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373", decimals: 18 }),
  Object.freeze({ symbol: "ASML", name: "ASML Holding NV", address: "0x47F93d52cBeC7C6D2CfC080e154002370a60dAEA", decimals: 18 }),
  Object.freeze({ symbol: "AVGO", name: "Broadcom", address: "0x156E175DD063a8cE274C50654eF40e0032b3fbcF", decimals: 18 }),
  Object.freeze({ symbol: "BA", name: "Boeing", address: "0x4D21483a44Bf67a86b77E3dA301411880797D452", decimals: 18 }),
  Object.freeze({ symbol: "BABA", name: "Alibaba", address: "0xad25Ac6C84D497db898fa1E8387bf6Af3532a1c4", decimals: 18 }),
  Object.freeze({ symbol: "BB", name: "Blackberry", address: "0x48E39E56aCdbA37b09020C0b734A613C9a2f100A", decimals: 18 }),
  Object.freeze({ symbol: "BE", name: "Bloom Energy", address: "0x822CC93fFD030293E9842c30BBD678F530701867", decimals: 18 }),
  Object.freeze({ symbol: "CBRS", name: "Cerebras Systems", address: "0x5c90450Bbb4273D7b2f17CF6917AEB237A569679", decimals: 18 }),
  Object.freeze({ symbol: "CCL", name: "Carnival Corporation", address: "0x9651342CeA770aE9a2969Ba2A52611523146aef9", decimals: 18 }),
  Object.freeze({ symbol: "CLSK", name: "CleanSpark", address: "0xcBB95BBF36099d34dA091dc6Fa6F49EfA257Cee3", decimals: 18 }),
  Object.freeze({ symbol: "COIN", name: "Coinbase", address: "0x6330D8C3178a418788dF01a47479c0ce7CCF450b", decimals: 18 }),
  Object.freeze({ symbol: "COST", name: "Costco", address: "0x4EA005168D7F09a7A0Ba9D1DEf21a479950E44C2", decimals: 18 }),
  Object.freeze({ symbol: "CRCL", name: "Circle Internet Group", address: "0xdF0992E440dD0be65BD8439b609d6D4366bf1CB5", decimals: 18 }),
  Object.freeze({ symbol: "CRWV", name: "CoreWeave", address: "0x5f10A1C971B69e47e059e1dC91901B59b3fB49C3", decimals: 18 }),
  Object.freeze({ symbol: "DELL", name: "Dell", address: "0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd", decimals: 18 }),
  Object.freeze({ symbol: "DIS", name: "Disney", address: "0x501B1B3B79750313AD2C4CcCD08586c4C17d7283", decimals: 18 }),
  Object.freeze({ symbol: "DJT", name: "Trump Media & Technology Group", address: "0x1D11f0496982706C5e14A514D4E79F2e6BdE4516", decimals: 18 }),
  Object.freeze({ symbol: "EWY", name: "iShares MSCI South Korea fund", address: "0x7f0aBeF0C07280F82c6a08ead09dEd6BAE2C13Fc", decimals: 18 }),
  Object.freeze({ symbol: "F", name: "Ford Motor", address: "0x25C288E6D899b9BC30160965aD9644c67e73bE0C", decimals: 18 }),
  Object.freeze({ symbol: "FIG", name: "Figma", address: "0x41F4267525a8AFf329540eF24fD83d9044758B33", decimals: 18 }),
  Object.freeze({ symbol: "GLD", name: "SPDR Gold Trust", address: "0xC9a981FEE1F9DEc688bb123ccDeCc63D0deBFC4e", decimals: 18 }),
  Object.freeze({ symbol: "GLXY", name: "Galaxy Digital Inc.", address: "0x2D427692E928fa156ec22acfaBaFA0447C5805B7", decimals: 18 }),
  Object.freeze({ symbol: "GME", name: "GameStop", address: "0x1b0E319c6A659F002271B69dB8A7df2F911c153E", decimals: 18 }),
  Object.freeze({ symbol: "GOOGL", name: "Alphabet Class A", address: "0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3", decimals: 18 }),
  Object.freeze({ symbol: "HIMS", name: "Hims & Hers Health", address: "0xCceE82fE024c36fA15E1005edE3E9e4787e23D09", decimals: 18 }),
  Object.freeze({ symbol: "IBM", name: "IBM", address: "0x980dcf6766FA79f5Cf0c4AAdb3ab477ff15a9619", decimals: 18 }),
  Object.freeze({ symbol: "INDA", name: "iShares MSCI India ETF", address: "0xACEF2e09adb47aD6aBeBAD9fF06689E60615C2B6", decimals: 18 }),
  Object.freeze({ symbol: "INTC", name: "Intel", address: "0xc72b96e0E48ecd4DC75E1e45396e26300BC39681", decimals: 18 }),
  Object.freeze({ symbol: "IONQ", name: "IonQ", address: "0x558378E000D634A36593E338eBacdd6207640EfE", decimals: 18 }),
  Object.freeze({ symbol: "JNJ", name: "Johnson & Johnson", address: "0x03DfbBE0AC4E7bCDaFd08eD41A400326B77D8c80", decimals: 18 }),
  Object.freeze({ symbol: "LLY", name: "Eli Lilly", address: "0x8005d266423c7ea827372c9c864491e5786600ea", decimals: 18 }),
  Object.freeze({ symbol: "LMT", name: "Lockheed", address: "0x329fcACEb9AD6F9580DD5F643fed0646900D043c", decimals: 18 }),
  Object.freeze({ symbol: "LULU", name: "Lululemon", address: "0x4e62068525Ab11FE768e29dfD00ef909B9803016", decimals: 18 }),
  Object.freeze({ symbol: "MCD", name: "McDonald's", address: "0x2fdaa4604F10F4AE7f66fa48A174bCd25b1ece20", decimals: 18 }),
  Object.freeze({ symbol: "META", name: "Meta Platforms", address: "0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35", decimals: 18 }),
  Object.freeze({ symbol: "MRNA", name: "Moderna", address: "0x43B07D15cE533bEc5476d70C22a78a1B2B662155", decimals: 18 }),
  Object.freeze({ symbol: "MRVL", name: "Marvell Technology", address: "0x62fd0668e10D8B72339BE2DCF7643001688ff13B", decimals: 18 }),
  Object.freeze({ symbol: "MSFT", name: "Microsoft", address: "0xe93237C50D904957Cf27E7B1133b510C669c2e74", decimals: 18 }),
  Object.freeze({ symbol: "MSTR", name: "Strategy Inc.", address: "0xec262a75e413fAfD0dF80480274532C79D42da09", decimals: 18 }),
  Object.freeze({ symbol: "MU", name: "Micron Technology", address: "0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD", decimals: 18 }),
  Object.freeze({ symbol: "NBIS", name: "Nebius Group", address: "0x9D9c6684F596F66a64C030B93A886D51Fd4D7931", decimals: 18 }),
  Object.freeze({ symbol: "NET", name: "Cloudflare, Inc. Class A common stock", address: "0x116F00968269B7bfbaD4109cE591d6E74c0601d4", decimals: 18 }),
  Object.freeze({ symbol: "NFLX", name: "Netflix", address: "0xE0444EF8BF4eD74f74FD73686e2ddF4C1c5591E8", decimals: 18 }),
  Object.freeze({ symbol: "NU", name: "Nu", address: "0x408c14038a04f7bD235329E26d2bf569ee20e250", decimals: 18 }),
  Object.freeze({ symbol: "NVDA", name: "NVIDIA", address: "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC", decimals: 18 }),
  Object.freeze({ symbol: "ON", name: "ON Semiconductor", address: "0xbBD09F72b025360FeE5C928053Dca6248d35be54", decimals: 18 }),
  Object.freeze({ symbol: "ORCL", name: "Oracle", address: "0xb0992820E760d836549ba69BC7598b4af75dEE03", decimals: 18 }),
  Object.freeze({ symbol: "PFE", name: "Pfizer", address: "0x7066A64c24e4206CD62E83bf198c1E7EB361F51e", decimals: 18 }),
  Object.freeze({ symbol: "PLTR", name: "Palantir Technologies", address: "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A", decimals: 18 }),
  Object.freeze({ symbol: "PYPL", name: "PayPal", address: "0xa45aBDc77918F7B9199b022eEe400C0BC5712BD2", decimals: 18 }),
  Object.freeze({ symbol: "QQQ", name: "Invesco QQQ", address: "0xD5f3879160bc7c32ebb4dC785F8a4F505888de68", decimals: 18 }),
  Object.freeze({ symbol: "QUBT", name: "Quantum Computing", address: "0x59818904ab4cE163b3cE4FfB64f2D6Ca02c434B4", decimals: 18 }),
  Object.freeze({ symbol: "RBLX", name: "Roblox", address: "0xF0C4BF4C582cb3836e98394b1d4e7B7281101bE8", decimals: 18 }),
  Object.freeze({ symbol: "RCAT", name: "Red Cat", address: "0xFDE6b5d9BB419B10C23268c74e369AbFF39C0460", decimals: 18 }),
  Object.freeze({ symbol: "RDDT", name: "Reddit", address: "0x05b37Fb53A299a1b874A619e1c4C404D52C36F4C", decimals: 18 }),
  Object.freeze({ symbol: "RGTI", name: "Rigetti Computing", address: "0x284358abc07F9359f19f4b5b4aC91901Be2597Ba", decimals: 18 }),
  Object.freeze({ symbol: "RIVN", name: "Rivian Automotive", address: "0xB1BF26c1D20ff267A4f93550d1E0d06ac40a114B", decimals: 18 }),
  Object.freeze({ symbol: "RKLB", name: "Rocket Lab Corporation", address: "0x3b14C39E89D60D627b42a1A4CA45b5bb45Fc12e2", decimals: 18 }),
  Object.freeze({ symbol: "SGOV", name: "iShares 0-3 Month Treasury Bond", address: "0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5", decimals: 18 }),
  Object.freeze({ symbol: "SHOP", name: "Shopify", address: "0xF53F66751B1Eff985311b693531E3290F600c410", decimals: 18 }),
  Object.freeze({ symbol: "SKHY", name: "SK hynix Inc. American Depositary Shares", address: "0x84CAb63bc87912E71ad199ff14A0bA45de68FeF8", decimals: 18 }),
  Object.freeze({ symbol: "SLV", name: "iShares Silver Trust", address: "0x411eFb0E7f985935DAec3D4C3ebaEa0d0AD7D89f", decimals: 18 }),
  Object.freeze({ symbol: "SNAP", name: "Snap", address: "0xF6589F11Bc40b669e584073F428B05562F568733", decimals: 18 }),
  Object.freeze({ symbol: "SNDK", name: "Sandisk Corporation", address: "0xB90A19fF0Af67f7779afF50A882A9CfF42446400", decimals: 18 }),
  Object.freeze({ symbol: "SOXX", name: "iShares Semiconductor ETF", address: "0x75742c18BC1f1C5c5f448f4C9D9C6F66dafAAa38", decimals: 18 }),
  Object.freeze({ symbol: "SPCX", name: "Space Exploration Technologies Corp. Class A Common Stock", address: "0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa", decimals: 18 }),
  Object.freeze({ symbol: "SPY", name: "SPDR S&P 500 ETF Trust", address: "0x117cc2133c37B721F49dE2A7a74833232B3B4C0C", decimals: 18 }),
  Object.freeze({ symbol: "TSLA", name: "Tesla", address: "0x322F0929c4625eD5bAd873c95208D54E1c003b2d", decimals: 18 }),
  Object.freeze({ symbol: "TSM", name: "Taiwan Semiconductor Manufacturing", address: "0x58FfE4a942d3885bAa22D7520691F611EF09e7AA", decimals: 18 }),
  Object.freeze({ symbol: "TTEQ", name: "T. Rowe Price Exchange-Traded Funds, Inc. T. Rowe Price Technology ETF", address: "0x80E10255A83B257F5A8674D363F547842aa53b8e", decimals: 18 }),
  Object.freeze({ symbol: "TTWO", name: "Take-Two Interactive Software", address: "0x5e81213613b6B86EaB4c6c50d718d34359459786", decimals: 18 }),
  Object.freeze({ symbol: "UBER", name: "Uber", address: "0xbd335Aa5A1693F0121A5c0Ef18A080E9958DA78b", decimals: 18 }),
  Object.freeze({ symbol: "UPS", name: "UPS", address: "0xf23250dac154D05Bb671CB0d0eBEf3c635c79CE2", decimals: 18 }),
  Object.freeze({ symbol: "USAR", name: "USA Rare Earth", address: "0xd917B029C761D264c6A312BBbcDA868658eF86a6", decimals: 18 }),
  Object.freeze({ symbol: "USO", name: "United States Oil Fund", address: "0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344", decimals: 18 }),
  Object.freeze({ symbol: "V", name: "Visa", address: "0x9BFF87700337babF5099e99F322F888DafB1d551", decimals: 18 }),
  Object.freeze({ symbol: "VTI", name: "Vanguard Morningstar Total Stock Market ETF", address: "0x0594134DF3f171a354D9C85eBD65b7A6148F6D09", decimals: 18 }),
  Object.freeze({ symbol: "WULF", name: "TeraWulf", address: "0x348Be1A8663f15edDe5CDf8A96BB69078f7aB6Fd", decimals: 18 }),
  Object.freeze({ symbol: "XOM", name: "ExxonMobil Holdings Corporation", address: "0xf9B46d3D1B22199D4D1025a9cEDB540A33F1a2d5", decimals: 18 }),
]);

/** Explorer page for a token contract. */
export const tokenUrl = (address) => EXPLORER_URL + "/token/" + address;

/** Explorer page for a transaction. */
export const txUrl = (hash) => EXPLORER_URL + "/tx/" + hash;

/** Look up a Stock Token by symbol, case-insensitive. */
export function findStockToken(symbol) {
  const s = String(symbol || "").trim().toUpperCase();
  return STOCK_TOKENS.find((t) => t.symbol === s) || null;
}
