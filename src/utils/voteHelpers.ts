import { Request, Response } from 'express';
import { createSupabaseClient } from '../config/supabase';
import { VotesObject } from '../types';

export const calculateVoteTotal = (votes: VotesObject = {}): number => {
  let count = 0;
  Object.values(votes).forEach(vote => {
    if (vote === 'upvote') count++;
    else if (vote === 'downvote') count--;
  });
  return count;
};

interface HandleVoteParams {
  id: string;
  userId: string;
  vote: 'up' | 'down';
  table: 'questions' | 'answers';
  req: Request;
  res: Response;
}

export const handleVote = async ({
  id,
  userId,
  vote,
  table,
  req,
  res
}: HandleVoteParams): Promise<VotesObject> => {
  const supabase = createSupabaseClient({ req, res });

  // Get current votes
  const { data: currentData, error: fetchError } = await supabase
    .from(table)
    .select('votes')
    .eq('id', id)
    .single();

  if (fetchError) {
    throw new Error(`Failed to fetch ${table} votes: ${fetchError.message}`);
  }

  // Initialize votes object if it doesn't exist
  const currentVotes: VotesObject = currentData.votes || {};
  
  // Convert vote to the expected format
  const voteType = vote === 'up' ? 'upvote' : 'downvote';
  
  // Check if user has already voted
  const existingVote = currentVotes[userId];
  
  if (existingVote === voteType) {
    // User is voting the same way again, remove their vote
    delete currentVotes[userId];
  } else {
    // User is voting differently or for the first time
    currentVotes[userId] = voteType;
  }

  return currentVotes;
}; 