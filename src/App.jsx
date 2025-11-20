import React, { useEffect, useMemo, useState } from 'react'
import { Wallet, HandHeart, ShieldCheck, Plus, ArrowRight, BadgeCheck, Gift, Loader2, ExternalLink, LogOut, X, User, Coins, ChevronRight, Copy, Check, Trophy, Bookmark } from 'lucide-react'
import { ethers } from 'ethers'

// Placeholder real-wallet functions for future integration
export async function connectWalletReal() {
  if (!window.ethereum) throw new Error('MetaMask not found')
  const provider = new ethers.BrowserProvider(window.ethereum)
  await provider.send('eth_requestAccounts', [])
  const signer = await provider.getSigner()
  const addr = await signer.getAddress()
  const balWei = await provider.getBalance(addr)
  const balEth = Number(ethers.formatEther(balWei))
  return { provider, signer, addr, balEth }
}

export async function loadContract(signerOrProvider) {
  try {
    const artifact = await import('./contract/Charity.json')
    const addressFile = await import('./contract/address.json')
    const contract = new ethers.Contract(addressFile.address, artifact.abi, signerOrProvider)
    return contract
  } catch (e) {
    return null
  }
}

export async function sendTransaction(txPromise) {
  const tx = await txPromise
  const receipt = await tx.wait()
  return receipt
}

function classNames(...c) { return c.filter(Boolean).join(' ') }

function shortAddr(addr) {
  if (!addr) return ''
  return addr.slice(0, 6) + '...' + addr.slice(-4)
}

function randomEth(min = 5, max = 10) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(4))
}

function randomHex(len = 64) {
  const chars = 'abcdef0123456789'
  let out = '0x'
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

function randomIpfs() {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  let out = 'Qm'
  for (let i = 0; i < 44; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

function getInitials(name) {
  return name
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 3)
    .toUpperCase()
}

function ProgressBar({ value, max }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))
  return (
    <div className="progress"><span style={{ width: pct + '%' }} /></div>
  )
}

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <div className="section glass-hover fade-in">
      <div className="flex items-center gap-3">
        <div className="badge"><Icon size={16} />{label}</div>
      </div>
      <div className="mt-3 text-3xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-sm text-slate-400">{hint}</div>}
    </div>
  )
}

function Toast({ item, onDone }) {
  useEffect(() => {
    const t = setTimeout(() => onDone(item.id), item.duration || 3000)
    return () => clearTimeout(t)
  }, [item, onDone])
  return (
    <div className="glass px-4 py-3 fade-in">
      <div className="flex items-center gap-3">
        {item.icon}
        <div>
          <div className="font-medium">{item.title}</div>
          {item.message && <div className="text-sm text-slate-400">{item.message}</div>}
        </div>
      </div>
    </div>
  )
}

function useToasts() {
  const [toasts, setToasts] = useState([])
  const push = (toast) => {
    const id = crypto.randomUUID()
    setToasts((t) => [...t, { id, ...toast }])
    return id
  }
  const remove = (id) => setToasts((t) => t.filter(x => x.id !== id))
  return { toasts, push, remove }
}

function Modal({ open, onClose, children, maxW = 'max-w-xl' }) {
  if (!open) return null
  return (
    <div className="modal">
      <div className="modal-overlay" onClick={onClose} />
      <div className={classNames('modal-content', maxW)}>
        <button className="absolute right-3 top-3 btn btn-secondary p-2" aria-label="Close" onClick={onClose}><X size={16} /></button>
        {children}
      </div>
    </div>
  )
}

export default function App() {
  // Wallet state (simulated)
  const [isConnected, setIsConnected] = useState(false)
  const [walletAddress, setWalletAddress] = useState('')
  const [balance, setBalance] = useState(0)
  const [provider, setProvider] = useState(null)
  const [signer, setSigner] = useState(null)
  const [contract, setContract] = useState(null)

  // App data
  const [ngos, setNgos] = useState([])
  const [donations, setDonations] = useState([]) // all donations
  const [badges, setBadges] = useState([])

  // UI state
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showRegister, setShowRegister] = useState(false)
  const [showDonate, setShowDonate] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [selectedNgo, setSelectedNgo] = useState(null)

  // Forms
  const [regForm, setRegForm] = useState({ name: '', description: '', targetAmount: '' })
  const [donForm, setDonForm] = useState({ amount: '', donorName: '', anonymous: false })

  // UX
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  // Toasts
  const { toasts, push, remove } = useToasts()

  // Derived
  const myDonations = useMemo(() => donations.filter(d => d.from === walletAddress), [donations, walletAddress])
  const totalRaised = useMemo(() => ngos.reduce((s, n) => s + n.currentFunds, 0), [ngos])

  // Connect wallet: try real MetaMask first, fallback to simulation
  const connectWallet = async () => {
    setLoading(true)
    try {
      try {
        const res = await connectWalletReal()
        setProvider(res.provider)
        setSigner(res.signer)
        setWalletAddress(res.addr)
        setBalance(parseFloat(res.balEth.toFixed(4)))
        setIsConnected(true)
        const c = await loadContract(res.signer)
        if (c) setContract(c)
        push({ title: 'Wallet connected', message: shortAddr(res.addr) + ' • ' + parseFloat(res.balEth.toFixed(4)) + ' ETH', icon: <Wallet size={16} /> })
        return
      } catch (err) {
        // Fallback to simulation
        await new Promise(r => setTimeout(r, 500))
        const addr = '0x' + randomHex(40).slice(2)
        const bal = randomEth(5, 10)
        setWalletAddress(addr)
        setBalance(bal)
        setIsConnected(true)
        push({ title: 'Simulated wallet', message: shortAddr(addr) + ' • ' + bal + ' ETH', icon: <Wallet size={16} /> })
      }
    } finally {
      setLoading(false)
    }
  }

  const disconnectWallet = () => {
    setIsConnected(false)
    setWalletAddress('')
    setBalance(0)
    setProvider(null)
    setSigner(null)
    setContract(null)
    push({ title: 'Disconnected', message: 'Wallet disconnected', icon: <LogOut size={16} /> })
  }

  // Register NGO (only connected)
  const registerNgo = async (e) => {
    e?.preventDefault?.()
    if (!isConnected) return push({ title: 'Connect wallet', message: 'Only connected wallets can register NGOs', icon: <ShieldCheck size={16} /> })
    const { name, description, targetAmount } = regForm
    if (!name || !description || !targetAmount || Number(targetAmount) <= 0) {
      return push({ title: 'Invalid form', message: 'Fill all fields with valid values', icon: <ShieldCheck size={16} /> })
    }
    if (contract) {
      try {
        setLoading(true)
        const tx = await contract.registerNGO(name.trim(), description.trim(), ethers.parseEther(String(targetAmount)))
        const receipt = await tx.wait()
        // Fetch latest NGO count and last NGO details
        const count = Number(await contract.getNGOCount())
        const id = count - 1
        const g = await contract.getNGO(id)
        const ngo = {
          id: id,
          name: g[1],
          ownerWallet: g[2],
          description: g[3],
          targetAmount: parseFloat(ethers.formatEther(g[4])),
          currentFunds: parseFloat(ethers.formatEther(g[5])),
          verified: g[6],
          donations: [],
        }
        setNgos(prev => [ngo, ...prev])
        setRegForm({ name: '', description: '', targetAmount: '' })
        setShowRegister(false)
        push({ title: 'NGO registered', message: `${ngo.name} @ id ${id} (on-chain)`, icon: <ShieldCheck size={16} /> })
      } catch (err) {
        push({ title: 'Register failed', message: err?.message?.slice(0, 120) || 'Error', icon: <ShieldCheck size={16} /> })
      } finally {
        setLoading(false)
      }
    } else {
      const ngo = {
        id: crypto.randomUUID(),
        name: name.trim(),
        ownerWallet: walletAddress,
        description: description.trim(),
        targetAmount: Number(targetAmount),
        currentFunds: 0,
        verified: true,
        donations: [],
      }
      setNgos(prev => [ngo, ...prev])
      setRegForm({ name: '', description: '', targetAmount: '' })
      setShowRegister(false)
      push({ title: 'NGO registered', message: `${ngo.name} (simulated)`, icon: <ShieldCheck size={16} /> })
    }
  }

  // Open donate modal
  const openDonate = (ngo) => {
    setSelectedNgo(ngo)
    setDonForm({ amount: '', donorName: '', anonymous: false })
    setShowDonate(true)
  }

  // Donate
  const donate = async (e) => {
    e?.preventDefault?.()
    if (!isConnected) return push({ title: 'Connect wallet', message: 'Connect wallet to donate', icon: <Wallet size={16} /> })
    const amt = Number(donForm.amount)
    if (!selectedNgo || !amt || amt <= 0) return push({ title: 'Invalid amount', message: 'Enter a valid ETH amount', icon: <Coins size={16} /> })
    if (contract && signer) {
      try {
        setLoading(true)
        const ipfsHash = randomIpfs()
        const donorName = donForm.anonymous ? 'Anonymous' : (donForm.donorName?.trim() || 'Anonymous')
        const tx = await contract.donate(Number(selectedNgo.id), donorName, ipfsHash, { value: ethers.parseEther(String(amt)) })
        const receipt = await tx.wait()
        const txHash = receipt.hash

        // Refresh balances and NGO data from chain for this NGO
        const g = await contract.getNGO(Number(selectedNgo.id))
        const updated = {
          ...selectedNgo,
          currentFunds: parseFloat(ethers.formatEther(g[5])),
        }
        setNgos(list => list.map(n => n.id === selectedNgo.id ? updated : n))

        // Update local balance from provider
        try {
          const balWei = await provider.getBalance(walletAddress)
          setBalance(parseFloat(Number(ethers.formatEther(balWei)).toFixed(4)))
        } catch {}

        // Add to history
        const donation = {
          ngoId: selectedNgo.id,
          ngoName: selectedNgo.name,
          donorName,
          amount: amt,
          txHash,
          timestamp: Date.now(),
          ipfsHash,
          from: walletAddress,
        }
        setDonations(prev => [donation, ...prev])

        // Badge
        const badge = {
          id: crypto.randomUUID(),
          ngoId: selectedNgo.id,
          ngoName: selectedNgo.name,
          amount: amt,
          owner: walletAddress,
          mintedAt: Date.now(),
          initials: getInitials(selectedNgo.name),
          txHash,
        }
        setBadges(b => [badge, ...b])

        setShowDonate(false)
        push({ title: 'Donation sent', message: `${amt} ETH → ${selectedNgo.name} (MetaMask)`, icon: <HandHeart size={16} /> })
      } catch (err) {
        push({ title: 'Donation failed', message: err?.message?.slice(0, 120) || 'Error', icon: <Coins size={16} /> })
      } finally {
        setLoading(false)
      }
    } else {
      if (amt > balance) return push({ title: 'Insufficient balance', message: `You have ${balance} ETH`, icon: <Coins size={16} /> })
      setLoading(true)
      await new Promise(r => setTimeout(r, 2000))
      const txHash = randomHex(64)
      const ipfsHash = randomIpfs()
      const donation = {
        ngoId: selectedNgo.id,
        ngoName: selectedNgo.name,
        donorName: donForm.anonymous ? 'Anonymous' : (donForm.donorName?.trim() || 'Anonymous'),
        amount: amt,
        txHash,
        timestamp: Date.now(),
        ipfsHash,
        from: walletAddress,
      }
      setBalance(b => parseFloat((b - amt).toFixed(4)))
      setNgos(list => list.map(n => n.id === selectedNgo.id ? { ...n, currentFunds: parseFloat((n.currentFunds + amt).toFixed(4)), donations: [donation, ...n.donations] } : n))
      setDonations(prev => [donation, ...prev])
      const badge = { id: crypto.randomUUID(), ngoId: selectedNgo.id, ngoName: selectedNgo.name, amount: amt, owner: walletAddress, mintedAt: Date.now(), initials: getInitials(selectedNgo.name), txHash }
      setBadges(b => [badge, ...b])
      setShowDonate(false)
      setLoading(false)
      push({ title: 'Donation successful', message: `${amt} ETH → ${selectedNgo.name} (simulated)`, icon: <HandHeart size={16} /> })
    }
  }

  // Details modal
  const openDetails = (ngo) => { setSelectedNgo(ngo); setShowDetails(true) }

  // Load NGOs from chain if contract available; else seed demo
  useEffect(() => {
    let cancel = false
    const load = async () => {
      try {
        // Try read-only provider for contract even before wallet connect
        const c = await loadContract(provider ?? (window.ethereum ? new ethers.BrowserProvider(window.ethereum) : null))
        if (c) {
          setContract(prev => prev || c)
          const count = Number(await c.getNGOCount())
          const items = []
          for (let i = 0; i < count; i++) {
            const g = await c.getNGO(i)
            items.push({
              id: i,
              name: g[1],
              ownerWallet: g[2],
              description: g[3],
              targetAmount: parseFloat(ethers.formatEther(g[4])),
              currentFunds: parseFloat(ethers.formatEther(g[5])),
              verified: g[6],
              donations: [],
            })
          }
          if (!cancel) setNgos(items.reverse())
          // Load past donation events
          try {
            const filter = c.filters.DonationMade()
            const logs = await c.queryFilter(filter, 0, 'latest')
            const hist = logs.map(l => ({
              ngoId: Number(l.args[0]),
              donor: l.args[1],
              amount: parseFloat(ethers.formatEther(l.args[2])),
              donorName: l.args[3],
              ipfsHash: l.args[4],
              timestamp: Number(l.args[5]) * 1000,
              txHash: l.transactionHash,
              ngoName: items.find(x => x.id === Number(l.args[0]))?.name || `NGO #${Number(l.args[0])}`,
              from: l.args[1],
            }))
            if (!cancel) setDonations(hist.sort((a,b)=>b.timestamp-a.timestamp))
          } catch {}
          return
        }
      } catch {}
      // Seed demo
      if (!cancel) setNgos([
        { id: 'ngo-1', name: 'Clean Water Initiative', ownerWallet: '0x12ab...90ef', description: 'Bringing clean water to rural communities across regions.', targetAmount: 50, currentFunds: 12.5, verified: true, donations: [] },
        { id: 'ngo-2', name: 'Education For All', ownerWallet: '0x77cd...12fa', description: 'Scholarships and school supplies for underprivileged children.', targetAmount: 80, currentFunds: 28.3, verified: true, donations: [] },
      ])
    }
    load()
    return () => { cancel = true }
  }, [provider])

  // Copy address
  const copyAddr = async () => {
    if (!walletAddress) return
    await navigator.clipboard.writeText(walletAddress)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  // Components
  const Navbar = () => (
    <div className="sticky top-0 z-40">
      <div className="p-4">
        <div className="section flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-brand-600/20 grid place-items-center text-brand-300"><HandHeart /></div>
            <div>
              <div className="font-bold text-xl">FairFund</div>
              <div className="text-xs text-slate-400">Decentralized Transparent Donation DApp</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="hidden md:flex items-center gap-1 mr-2">
              {[
                { k: 'dashboard', label: 'Dashboard', icon: <ShieldCheck size={16} /> },
                { k: 'donations', label: 'My Donations', icon: <Gift size={16} /> },
                { k: 'badges', label: 'My Badges', icon: <BadgeCheck size={16} /> },
              ].map(tab => (
                <button key={tab.k} onClick={() => setActiveTab(tab.k)} className={classNames('btn btn-secondary', activeTab === tab.k && 'ring-2 ring-brand-500/40')}>
                  {tab.icon}{tab.label}
                </button>
              ))}
            </nav>
            {!isConnected ? (
              <button onClick={connectWallet} disabled={loading} className="btn btn-primary">
                {loading ? <Loader2 className="animate-spin" size={16} /> : <Wallet size={16} />} Connect Wallet
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <div className="hidden md:flex items-center gap-2 badge">
                  <Coins size={14} /> {balance} ETH
                </div>
                <button onClick={copyAddr} className="btn btn-secondary">
                  <User size={16} /> {shortAddr(walletAddress)} {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>
                <button onClick={() => setShowRegister(true)} className="btn btn-secondary"><Plus size={16} /> Register NGO</button>
                <button onClick={disconnectWallet} className="btn btn-danger"><LogOut size={16} /> Disconnect</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )

  const Dashboard = () => (
    <div className="p-4 space-y-4">
      <div className="grid md:grid-cols-3 gap-4">
        <Stat icon={Coins} label="Total Raised" value={`${totalRaised.toFixed(4)} ETH`} hint="Across verified NGOs" />
        <Stat icon={ShieldCheck} label="Verified NGOs" value={ngos.length} hint="Open for donations" />
        <Stat icon={BadgeCheck} label="Badges Minted" value={badges.filter(b => b.owner === walletAddress).length} hint="Your achievements" />
      </div>

      <div className="section">
        <div className="flex items-center justify-between">
          <div className="card-title">Verified NGOs</div>
          <div className="text-sm text-slate-400">Support trusted causes</div>
        </div>
        <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ngos.map(ngo => (
            <div key={ngo.id} className="glass p-5 glass-hover fade-in">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-lg flex items-center gap-2">
                    <ShieldCheck className="text-brand-400" size={18} /> {ngo.name}
                  </div>
                  <div className="mt-1 text-sm text-slate-400 line-clamp-3">{ngo.description}</div>
                </div>
                <div className="badge"><Bookmark size={14} /> Verified</div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="text-slate-400">Raised</div>
                  <div className="font-medium">{ngo.currentFunds} / {ngo.targetAmount} ETH</div>
                </div>
                <ProgressBar value={ngo.currentFunds} max={ngo.targetAmount} />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <button onClick={() => openDonate(ngo)} className="btn btn-primary flex-1">
                  <HandHeart size={16} /> Donate
                </button>
                <button onClick={() => openDetails(ngo)} className="btn btn-secondary">
                  Details <ChevronRight size={16} />
                </button>
              </div>
            </div>
          ))}
          {ngos.length === 0 && (
            <div className="col-span-full text-center text-slate-400">No NGOs yet. Connect wallet and register one.</div>
          )}
        </div>
      </div>
    </div>
  )

  const DonationsPage = () => (
    <div className="p-4">
      <div className="section">
        <div className="card-title">My Donations</div>
        <div className="mt-4 space-y-3">
          {myDonations.map(d => (
            <div key={d.txHash} className="glass p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Gift />
                <div>
                  <div className="font-medium">{d.ngoName}</div>
                  <div className="text-sm text-slate-400">{d.donorName} • {new Date(d.timestamp).toLocaleString()}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{d.amount} ETH</div>
                <a className="text-xs text-brand-400 inline-flex items-center gap-1" target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${d.txHash}`}>
                  View Tx <ExternalLink size={12} />
                </a>
              </div>
            </div>
          ))}
          {myDonations.length === 0 && (
            <div className="text-slate-400">No donations yet.</div>
          )}
        </div>
      </div>
    </div>
  )

  const BadgesPage = () => {
    const myBadges = badges.filter(b => b.owner === walletAddress)
    return (
      <div className="p-4">
        <div className="section">
          <div className="card-title">My Badges</div>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myBadges.map(b => (
              <div key={b.id} className="glass p-5 text-center glass-hover fade-in">
                <div className="mx-auto h-20 w-20 rounded-2xl bg-brand-600/20 grid place-items-center text-2xl font-bold text-brand-200">
                  {b.initials}
                </div>
                <div className="mt-3 font-semibold">{b.ngoName}</div>
                <div className="text-sm text-slate-400">Donated {b.amount} ETH</div>
                <div className="mt-2 badge mx-auto"><Trophy size={14} /> NFT Badge (simulated)</div>
                <a className="mt-2 inline-flex items-center gap-1 text-xs text-brand-400" target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${b.txHash}`}>
                  View Mint Tx <ExternalLink size={12} />
                </a>
              </div>
            ))}
            {myBadges.length === 0 && <div className="text-slate-400">No badges yet.</div>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-full">
      <Navbar />

      {activeTab === 'dashboard' && <Dashboard />}
      {activeTab === 'donations' && <DonationsPage />}
      {activeTab === 'badges' && <BadgesPage />}

      {/* Register NGO Modal */}
      <Modal open={showRegister} onClose={() => setShowRegister(false)}>
        <form onSubmit={registerNgo} className="space-y-4">
          <div className="card-title flex items-center gap-2"><Plus size={18} /> Register NGO</div>
          <div>
            <label className="label">NGO Name</label>
            <input className="input mt-1" value={regForm.name} onChange={e => setRegForm({ ...regForm, name: e.target.value })} placeholder="e.g. Clean Water Initiative" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input mt-1 h-24" value={regForm.description} onChange={e => setRegForm({ ...regForm, description: e.target.value })} placeholder="Describe the mission and impact" />
          </div>
          <div>
            <label className="label">Target Amount (ETH)</label>
            <input type="number" step="0.0001" className="input mt-1" value={regForm.targetAmount} onChange={e => setRegForm({ ...regForm, targetAmount: e.target.value })} placeholder="e.g. 50" />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setShowRegister(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">Submit <ArrowRight size={16} /></button>
          </div>
        </form>
      </Modal>

      {/* Donate Modal */}
      <Modal open={showDonate} onClose={() => setShowDonate(false)}>
        <form onSubmit={donate} className="space-y-4">
          <div className="card-title flex items-center gap-2"><HandHeart size={18} /> Donate</div>
          {selectedNgo && (
            <div className="glass p-3">
              <div className="font-medium">{selectedNgo.name}</div>
              <div className="text-sm text-slate-400">Raised {selectedNgo.currentFunds} / {selectedNgo.targetAmount} ETH</div>
            </div>
          )}
          <div>
            <label className="label">Amount (ETH)</label>
            <input type="number" step="0.0001" className="input mt-1" value={donForm.amount} onChange={e => setDonForm({ ...donForm, amount: e.target.value })} placeholder="e.g. 1.25" />
          </div>
          <div>
            <label className="label">Your Name (optional)</label>
            <input className="input mt-1" value={donForm.donorName} onChange={e => setDonForm({ ...donForm, donorName: e.target.value })} placeholder="Leave empty for Anonymous" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={donForm.anonymous} onChange={e => setDonForm({ ...donForm, anonymous: e.target.checked })} /> Donate anonymously
          </label>
          <div className="flex items-center justify-between text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <Wallet size={14} /> {isConnected ? shortAddr(walletAddress) : 'Not connected'}
            </div>
            <div className="flex items-center gap-2">
              <Coins size={14} /> Balance: {balance} ETH
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setShowDonate(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? <Loader2 className="animate-spin" size={16} /> : 'Donate'} <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </Modal>

      {/* NGO Details Modal */}
      <Modal open={showDetails} onClose={() => setShowDetails(false)} maxW="max-w-2xl">
        {selectedNgo && (
          <div className="space-y-4">
            <div className="card-title flex items-center gap-2"><ShieldCheck size={18} /> {selectedNgo.name}</div>
            <div className="text-slate-300">{selectedNgo.description}</div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="glass p-4">
                <div className="text-sm text-slate-400">Progress</div>
                <div className="mt-1 font-medium">{selectedNgo.currentFunds} / {selectedNgo.targetAmount} ETH</div>
                <div className="mt-2"><ProgressBar value={selectedNgo.currentFunds} max={selectedNgo.targetAmount} /></div>
              </div>
              <div className="glass p-4">
                <div className="text-sm text-slate-400">Owner</div>
                <div className="mt-1 font-mono flex items-center gap-2">
                  {selectedNgo.ownerWallet}
                </div>
              </div>
            </div>
            <div className="glass p-4">
              <div className="font-medium mb-3">Recent Donations</div>
              <div className="space-y-2 max-h-64 overflow-auto pr-1">
                {(donations.filter(d => d.ngoId === selectedNgo.id).length > 0)
                  ? donations.filter(d => d.ngoId === selectedNgo.id).map(d => (
                      <div key={d.txHash} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <HandHeart size={14} /> {d.donorName}
                          <span className="text-slate-500">•</span>
                          <span className="text-slate-400">{new Date(d.timestamp).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{d.amount} ETH</span>
                          <a className="text-brand-400 inline-flex items-center gap-1" target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${d.txHash}`}>
                            Tx <ExternalLink size={12} />
                          </a>
                        </div>
                      </div>
                    ))
                  : <div className="text-slate-400">No donations yet.</div>}
              </div>
            </div>
            <div className="flex items-center justify-end">
              <button onClick={() => { setShowDetails(false); openDonate(selectedNgo) }} className="btn btn-primary">
                Donate <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map(t => <Toast key={t.id} item={t} onDone={remove} />)}
      </div>

      {/* Footer */}
      <div className="p-4">
        <div className="section text-xs text-slate-500 flex items-center justify-between">
          <div>Simulated blockchain in React state. Ready for ethers/web3 integration.</div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={12} /> FairFund v0.1
          </div>
        </div>
      </div>
    </div>
  )
}
