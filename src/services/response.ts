interface Message{
    role: 'user' | 'assistant';
    content: string;
    created_at: Date;
}

const MOCK_RES = {
    greeting: ["heyyy! kaise ho? :D", "hey there! What's up? :]"],
    questions: ["Intersting questions let me think..", "Good point! Here's what i think..."],
    default: ["That's Intersting! Tell me more..", "I see! whats more? :o"]
};

function detectIntent(message:string): 'greeting' | 'questions' | 'default' {
    const lower = message.toLowerCase();
    if(lower.match(/^(hi|hey|hello|yo|sup)/)) return 'greeting';
    if(lower.includes('?')) return 'questions';
    return 'default'
}

function pickRes(intent:string): string {
    const res = MOCK_RES[intent as keyof typeof MOCK_RES];
    return res[Math.floor(Math.random() * res.length)]
}

export async function* generateRes(input:string, history: Message[]): AsyncGenerator<string> {
   const intent = detectIntent(input);
   const res = pickRes(intent);

   const words = res.split(' ');
   for(const word of words) {
    yield word + ' ';
    await new Promise(r => setTimeout(r, 50))
   }
}