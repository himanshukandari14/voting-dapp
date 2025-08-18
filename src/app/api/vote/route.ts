import { NextRequest, NextResponse } from "next/server";
import { ActionGetResponse, ActionPostRequest, ACTIONS_CORS_HEADERS, createPostResponse } from "@solana/actions"
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import { Votingdapp } from "@/../anchor/target/types/votingdapp";
import { Program, BN } from '@coral-xyz/anchor';

import IDL from '../../../../anchor/target/idl/votingdapp.json';

export const OPTIONS = GET;
export async function GET (request: NextRequest) {
    const actionMetaData: ActionGetResponse = {
        icon:"https://www.sharmispassions.com/wp-content/uploads/2016/06/peanut-butter2.jpg",
        title:"Vote for your fav type of peanut butter",
        description:"vote between Crunchy and Smooth peanut butter",
        label:"Vote",
        links:{
            actions:[
                {
                    type:"post",
                    label:"Vote for Crunchy",
                    href:"/api/vote?candidate=Crunchy",
                
                },{
                    type:"post",
                    label:"Vote for Crunchy",
                    href:"/api/vote?candidate=Smooth",
                }
            ]
        }

    }
        return Response.json(actionMetaData,{ headers: ACTIONS_CORS_HEADERS})
}


export async function POST(request:NextRequest) {
    const url = new URL(request.url);
    const candidate= url.searchParams.get("candidate");

    if (candidate!="Crunchy" && candidate!="Smooth"){
        return new Response("Invalid candidate",{status:400, headers: ACTIONS_CORS_HEADERS});
    }

    const connection = new Connection("http://127.0.0.1:8899","confirmed");
    const program:Program<Votingdapp>= new Program(IDL as Votingdapp,{connection})
    const body: ActionPostRequest = await request.json();
    let voter;
    
    
    try {
        
        voter = new PublicKey( body.account); //verifies that is it even a valid public key or not
    } catch (error) {
        return new Response("Inavlid account", {status:400,headers:ACTIONS_CORS_HEADERS})
    }

    const instruction = await program.methods
    .vote(candidate, new BN(1))
    .accounts({
        signer:voter
    })
    .instruction();


    const blockhash = await connection.getLatestBlockhash();
    const transaction = new Transaction({
        feePayer:voter,
        blockhash:blockhash.blockhash,
        lastValidBlockHeight:blockhash.lastValidBlockHeight
    }).add(instruction)


    const response = await createPostResponse({
        fields:{
            type:"transaction",
            transaction: transaction
        }
    });

    return Response.json(response,{headers:ACTIONS_CORS_HEADERS})


}