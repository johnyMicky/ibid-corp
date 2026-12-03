const BITCOIN_LINK = /^https:\/\/(?:mempool\.space|blockstream\.info)\/tx\/([a-f0-9]{64})\/?$/i;
const ETHEREUM_LINK = /^https:\/\/etherscan\.io\/tx\/(0x[a-f0-9]{64})\/?$/i;

export async function verifyPublicTransaction(link) {
  const bitcoin = BITCOIN_LINK.exec(link);
  const ethereum = ETHEREUM_LINK.exec(link);
  if (!bitcoin && !ethereum) {
    throw new Error("Paste a public transaction link from mempool.space, blockstream.info or etherscan.io.");
  }

  const id = (bitcoin || ethereum)[1].toLowerCase();
  const options = { redirect: "error", signal: AbortSignal.timeout(7000) };
  let found;
  try {
    const result = bitcoin
      ? await fetch(`https://blockstream.info/api/tx/${id}`, options)
      : await fetch("https://ethereum-rpc.publicnode.com", {
          ...options,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionByHash", params: [id] }),
        });
    if (!result.ok && result.status !== 404) throw new Error("Lookup failed");
    if (result.ok) {
      const data = await result.json();
      if (data.error) throw new Error("Lookup failed");
      found = bitcoin ? data.txid === id : data.result?.hash?.toLowerCase() === id;
    }
  } catch {
    throw new Error("The blockchain lookup is temporarily unavailable. Try again.");
  }
  if (!found) throw new Error("That transaction was not found on the selected blockchain.");
  return {
    network: bitcoin ? "Bitcoin" : "Ethereum",
    url: bitcoin ? `https://blockstream.info/tx/${id}` : `https://etherscan.io/tx/${id}`,
  };
}
