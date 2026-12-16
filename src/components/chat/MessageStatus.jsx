import { Check, CheckCheck } from 'lucide-react'
export default function MessageStatus({ status }) {
  if (status === 'read') return <CheckCheck size={15} className="text-[#53bdeb]" />
  if (status === 'delivered') return <CheckCheck size={15} className="text-[#8696a0]" />
  return <Check size={15} className="text-[#8696a0]" />
}
