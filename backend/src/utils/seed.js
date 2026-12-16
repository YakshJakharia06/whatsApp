import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import Chat from '../models/Chat.js'
import Message from '../models/Message.js'

export async function seedDemoDataIfEmpty() {
  const existingUsers = await User.countDocuments()
  if (existingUsers > 0) return

  const passwordHash = await bcrypt.hash('password123', 10)

  const [alex, sophia, daniel, emma, michael, olivia] = await User.insertMany([
    {
      name: 'Alex Morgan',
      email: 'alex@demo.com',
      passwordHash,
      about: 'Available',
      avatar: 'https://i.pravatar.cc/150?img=12',
      phone: '+1 555-0100'
    },
    {
      name: 'Sophia Williams',
      email: 'sophia@demo.com',
      passwordHash,
      about: 'Coffee & code ☕',
      avatar: 'https://i.pravatar.cc/150?img=47',
      phone: '+1 555-0147'
    },
    {
      name: 'Daniel Johnson',
      email: 'daniel@demo.com',
      passwordHash,
      about: 'In meetings today',
      avatar: 'https://i.pravatar.cc/150?img=11',
      phone: '+1 555-0111'
    },
    {
      name: 'Emma Wilson',
      email: 'emma@demo.com',
      passwordHash,
      about: 'Designing interfaces',
      avatar: 'https://i.pravatar.cc/150?img=44',
      phone: '+1 555-0144'
    },
    {
      name: 'Michael Brown',
      email: 'michael@demo.com',
      passwordHash,
      about: 'At the gym',
      avatar: 'https://i.pravatar.cc/150?img=13',
      phone: '+1 555-0113'
    },
    {
      name: 'Olivia Davis',
      email: 'olivia@demo.com',
      passwordHash,
      about: 'Traveling ✈️',
      avatar: 'https://i.pravatar.cc/150?img=49',
      phone: '+1 555-0149'
    }
  ])

  const chat1 = await Chat.create({
    isGroup: false,
    participants: [alex._id, sophia._id],
    pinnedBy: [alex._id],
    unreadCounts: { [alex._id.toString()]: 1 }
  })

  const msg1 = await Message.create({
    chat: chat1._id,
    sender: sophia._id,
    text: 'Hey Alex! Welcome to your full-stack WhatsApp Clone 👋',
    deliveredTo: [alex._id],
    readBy: []
  })
  chat1.lastMessage = msg1._id
  await chat1.save()

  const designGroup = await Chat.create({
    isGroup: true,
    name: 'Design Team',
    avatar: 'https://i.pravatar.cc/150?img=3',
    participants: [alex._id, sophia._id, emma._id, daniel._id],
    admins: [alex._id]
  })

  const msg2 = await Message.create({
    chat: designGroup._id,
    sender: emma._id,
    text: 'I shared the new real-time chat layouts in our workspace.',
    deliveredTo: [alex._id, sophia._id, daniel._id],
    readBy: [alex._id]
  })
  designGroup.lastMessage = msg2._id
  await designGroup.save()

  console.log('Seeded demo users (alex@demo.com / sophia@demo.com, password: password123)')
}
