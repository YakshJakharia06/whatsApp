import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    about: { type: String, default: 'Available', trim: true, maxlength: 160 },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '', trim: true },
    online: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now }
  },
  { timestamps: true }
)

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    about: this.about,
    avatar: this.avatar,
    phone: this.phone,
    online: this.online,
    lastSeen: this.lastSeen
  }
}

export default mongoose.model('User', userSchema)
