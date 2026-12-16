export const currentUser = {
  id: 'me', name: 'Alex Morgan', about: 'Available', avatar: 'https://i.pravatar.cc/150?img=12'
}

export const initialChats = [
  { id:'c1', name:'Sophia Williams', avatar:'https://i.pravatar.cc/150?img=47', online:true, unread:2, pinned:true, lastMessage:'That sounds like a plan! 😊', time:'10:42 AM', status:'read' },
  { id:'c2', name:'Design Team', avatar:'https://i.pravatar.cc/150?img=3', group:true, members:'You, Mia, Oliver, Noah', unread:0, lastMessage:'Mia: I have shared the new files', time:'9:18 AM', status:'delivered' },
  { id:'c3', name:'Daniel Johnson', avatar:'https://i.pravatar.cc/150?img=11', online:false, unread:0, lastMessage:'Can you call me when free?', time:'Yesterday', status:'read' },
  { id:'c4', name:'Emma Wilson', avatar:'https://i.pravatar.cc/150?img=44', online:true, unread:0, lastMessage:'Thank you so much!', time:'Yesterday', status:'read' },
  { id:'c5', name:'Michael Brown', avatar:'https://i.pravatar.cc/150?img=13', online:false, unread:0, lastMessage:'Photo', time:'Monday', status:'delivered' },
  { id:'c6', name:'Olivia Davis', avatar:'https://i.pravatar.cc/150?img=49', online:false, unread:0, lastMessage:'See you tomorrow 👋', time:'Sunday', status:'read' },
  { id:'c7', name:'Family Group ❤️', avatar:'https://i.pravatar.cc/150?img=5', group:true, members:'You, Mom, Dad, Sarah', unread:0, lastMessage:'Mom: Dinner at 8?', time:'Saturday', status:'read' },
  { id:'c8', name:'James Miller', avatar:'https://i.pravatar.cc/150?img=60', online:false, unread:0, lastMessage:'Voice message', time:'Friday', status:'read' }
]

export const initialMessages = {
  c1: [
    { id:'m1', sender:'them', text:'Hey Alex! How are you doing?', time:'10:30 AM' },
    { id:'m2', sender:'me', text:'Hey Sophia! I am doing great. How about you?', time:'10:32 AM', status:'read' },
    { id:'m3', sender:'them', text:'Pretty good! Are we still on for coffee this weekend?', time:'10:35 AM' },
    { id:'m4', sender:'me', text:'Absolutely! Saturday afternoon works perfectly for me.', time:'10:38 AM', status:'read' },
    { id:'m5', sender:'them', text:'That sounds like a plan! 😊', time:'10:42 AM' }
  ],
  c2: [
    { id:'g1', sender:'them', author:'Mia', text:'Good morning team! I have shared the updated design files.', time:'9:10 AM' },
    { id:'g2', sender:'me', text:'Thanks Mia, I will review them today.', time:'9:14 AM', status:'read' },
    { id:'g3', sender:'them', author:'Oliver', text:'I have added my feedback as well.', time:'9:18 AM' }
  ],
  c3: [
    { id:'d1', sender:'them', text:'Hey, are you available for a quick discussion?', time:'Yesterday' },
    { id:'d2', sender:'me', text:'I am a little busy right now. Will message you soon.', time:'Yesterday', status:'read' },
    { id:'d3', sender:'them', text:'Can you call me when free?', time:'Yesterday' }
  ]
}
