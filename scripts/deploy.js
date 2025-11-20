import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import hre from 'hardhat';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const Charity = await hre.ethers.getContractFactory('Charity');
  const charity = await Charity.deploy();
  await charity.waitForDeployment();

  const address = await charity.getAddress();
  console.log('Charity deployed to:', address);

  const outDir = path.join(__dirname, '..', 'src', 'contract');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const artifact = await hre.artifacts.readArtifact('Charity');
  fs.writeFileSync(path.join(outDir, 'address.json'), JSON.stringify({ address }, null, 2));
  fs.writeFileSync(path.join(outDir, 'Charity.json'), JSON.stringify(artifact, null, 2));

  console.log('Wrote frontend artifacts to src/contract');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
