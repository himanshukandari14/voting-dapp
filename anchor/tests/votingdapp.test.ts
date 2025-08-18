import * as anchor from '@coral-xyz/anchor';
import { Program, BN } from '@coral-xyz/anchor';
import { Votingdapp } from '../target/types/votingdapp';
import IDL from '../target/idl/votingdapp.json';
import { PublicKey } from '@solana/web3.js';
import { startAnchor } from "solana-bankrun";
import { BankrunProvider } from "anchor-bankrun";

const votingAddress = new PublicKey("EQbaS98avZD2c1GUfiMKaYU8CGrJ9eL7DB5HAzc2TmcM");

describe('Create a system account',() => {

  let context;
  let provider;
  let pollAddress;
  anchor.setProvider(anchor.AnchorProvider.env())
  const votingProgram = anchor.workspace.Votingdapp as Program<Votingdapp>;

  beforeAll(async()=>{
    // context = await startAnchor("", [{ name: "votingdapp", programId: votingAddress }], []);
    // provider = new BankrunProvider(context);

    // votingProgram = new Program<Votingdapp>(
    //   IDL as Votingdapp,
    //   provider
    // );

    // Initialize poll once for all tests
    await votingProgram.methods.initializePoll(
      new BN(1),
      "what is ur fav type of peanut butter",
      new BN(0),
      new BN(1759508293),
    ).rpc();

    [pollAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, "le", 8)],
      votingAddress
    );
  });

  it("Initialise poll", async () => {
    const poll = await votingProgram.account.poll.fetch(pollAddress);
    console.log(poll);

    expect(poll.pollId.toNumber()).toEqual(1);
    expect(poll.description).toEqual("what is ur fav type of peanut butter");
    expect(poll.pollStart.toNumber()).toBeLessThan(poll.pollEnd.toNumber());
  });

  it('Initialise a candidate', async() => {
    await votingProgram.methods.initializeCandidate(
      "Smooth",
      new anchor.BN(1),
    ).rpc();

    await votingProgram.methods.initializeCandidate(
      "Crunchy",
      new anchor.BN(1),
    ).rpc();

    const [crunchyAddress]= PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8),Buffer.from("Crunchy")],
      votingAddress
    );
  
    const crunchyCandidate= await votingProgram.account.candidate.fetch(crunchyAddress);
    console.log(crunchyCandidate);
    expect(crunchyCandidate.candidateVotes.toNumber()).toEqual(0);

    const [smoothAddress]= PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8),Buffer.from("Smooth")],
      votingAddress
    );
  
    const smoothCandidate= await votingProgram.account.candidate.fetch(smoothAddress);
    console.log(smoothCandidate);
    expect(smoothCandidate.candidateVotes.toNumber()).toEqual(0);
  });

  it('Vote', async() => {
    await votingProgram.methods
    .vote(
      "Smooth",
      new anchor.BN(1)
    ).rpc();

    const [smoothAddress]= PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8),Buffer.from("Smooth")],
      votingAddress
    );
    const smoothCandidate= await votingProgram.account.candidate.fetch(smoothAddress);

    // After voting, the vote count should be 1, not 0
    expect(smoothCandidate.candidateVotes.toNumber()).toEqual(1);
  });
});