
import { useState } from "react"
import { Link } from "react-router-dom"
import { useRegisterMutation, useResendVerificationMutation } from "../services/authApi";
import { X, Check, ChevronDown, Loader2, Eye, EyeOff, Sparkles, Plus, Mail, Send, CheckCircle2 } from "lucide-react"

const PREDEFINED_SKILLS = [
  // Programming & Development
  "JavaScript",
  "TypeScript",
  "React.js",
  "Next.js",
  "Vue.js",
  "Angular",
  "Node.js",
  "Express.js",
  "Python",
  "Django",
  "Flask",
  "Java",
  "Spring Boot",
  "Kotlin",
  "Swift",
  "C",
  "C++",
  "C#",
  ".NET",
  "PHP",
  "Laravel",
  "Ruby",
  "Ruby on Rails",
  "Go (Golang)",
  "Rust",
  "GraphQL",
  "REST APIs",
  "WebSockets",
  "HTML",
  "CSS",
  "Tailwind CSS",
  "Bootstrap",
  "Sass",
  "Material UI",

  // DevOps & Cloud
  "Docker",
  "Kubernetes",
  "CI/CD Pipelines",
  "GitHub Actions",
  "GitLab CI/CD",
  "Jenkins",
  "AWS",
  "AWS Lambda",
  "Azure",
  "Google Cloud Platform (GCP)",
  "Firebase",
  "Terraform",
  "Ansible",
  "Linux Administration",
  "Bash Scripting",
  "Nginx",
  "Apache",

  // Data Science & AI
  "Machine Learning",
  "Deep Learning",
  "TensorFlow",
  "PyTorch",
  "Scikit-Learn",
  "NumPy",
  "Pandas",
  "Matplotlib",
  "Seaborn",
  "OpenCV",
  "Natural Language Processing (NLP)",
  "Computer Vision",
  "Big Data",
  "Apache Spark",
  "Hadoop",
  "SQL",
  "NoSQL",
  "MongoDB",
  "PostgreSQL",
  "MySQL",
  "Redis",

  // UI/UX & Design
  "Figma",
  "Adobe XD",
  "Sketch",
  "Photoshop",
  "Illustrator",
  "UI/UX Principles",
  "Wireframing",
  "Prototyping",
  "Responsive Design",
  "Accessibility (WCAG)",

  // Mobile Development
  "Android Development",
  "iOS Development",
  "Flutter",
  "React Native",
  "SwiftUI",
  "Jetpack Compose",

  // Cybersecurity
  "Ethical Hacking",
  "Penetration Testing",
  "Network Security",
  "Cryptography",
  "OWASP Top 10",
  "Security Best Practices",
  "ISO 27001",

  // Mathematics & Algorithms
  "Data Structures & Algorithms",
  "Competitive Programming",
  "Discrete Mathematics",
  "Linear Algebra",
  "Probability & Statistics",

  // Business & Soft Skills
  "Agile Methodology",
  "Scrum",
  "Kanban",
  "Project Management",
  "Communication Skills",
  "Leadership",
  "Team Collaboration",
  "Time Management",
  "Problem-Solving",
  "Critical Thinking",
  "Creativity",
  "Adaptability",
]

const SignUp = () => {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    skills: [],
    offeredSkills: [],
    desiredSkills: [],
    skillContext: "",
    learningGoals: [],
    skillLevel: "Intermediate",
    bio: "",
  })
  const [error, setError] = useState("")
  const [showSkillsDropdown, setShowSkillsDropdown] = useState(false)
  const [customInputs, setCustomInputs] = useState({
    skills: "",
    offeredSkills: "",
    desiredSkills: "",
    learningGoals: "",
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showVerifyNotice, setShowVerifyNotice] = useState(false)
  const [devVerificationLink, setDevVerificationLink] = useState("")
  const [resendStatus, setResendStatus] = useState({ message: "", isSuccess: false });
  const [registerUser, { isLoading }] = useRegisterMutation();
  const [resendVerification, { isLoading: isResending }] = useResendVerificationMutation();

  const handleResendInSignup = async () => {
    setResendStatus({ message: "", isSuccess: false });
    try {
      const res = await resendVerification({ email: formData.email.trim() }).unwrap();
      if (res?.verificationLink) setDevVerificationLink(res.verificationLink);
      setResendStatus({
        message: res?.message || "Verification email sent successfully! Please check your inbox and spam folder.",
        isSuccess: true,
      });
    } catch (err) {
      setResendStatus({
        message: err?.data?.message || err?.data?.error || "Failed to resend verification email. Please try again.",
        isSuccess: false,
      });
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const toggleSkill = (skill) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill) ? prev.skills.filter((s) => s !== skill) : [...prev.skills, skill],
    }))
  }

  const handleCustomInputChange = (field, value) => {
    setCustomInputs((prev) => ({ ...prev, [field]: value }))
  }

  const addCustomSkill = (field) => {
    const value = (customInputs[field] || "").trim();
    if (!value) return;
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value) ? prev[field] : [...prev[field], value],
    }))
    setCustomInputs((prev) => ({ ...prev, [field]: "" }))
  }

  const removeSkill = (field, skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((skill) => skill !== skillToRemove),
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    if (formData.username.trim().length < 3) {
      setError("Username must be at least 3 characters long")
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      return
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long")
      return
    }

    if (formData.bio && formData.bio.length > 1000) {
      setError("Bio must be at most 1000 characters")
      return
    }

    if (formData.skillContext && formData.skillContext.length > 1000) {
      setError("Skill context must be at most 1000 characters")
      return
    }

    try {
      const { username, email, password, skills, offeredSkills, desiredSkills, skillContext, learningGoals, skillLevel, bio } = formData;

      const res = await registerUser({
        username: username.trim(),
        email: email.trim(),
        password,
        skills,
        offeredSkills,
        desiredSkills,
        skillContext: skillContext.trim(),
        learningGoals,
        skillLevel,
        bio: bio.trim()
      }).unwrap();
      if (res?.verificationLink) {
        setDevVerificationLink(res.verificationLink);
      }
      setShowVerifyNotice(true);
    } catch (err) {
      console.error(err);
      const message = err?.data?.error || err?.data?.message || err?.error || err?.status || 'Registration failed. Please try again.';
      setError(message);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-900 dark:to-slate-800 py-12 px-4">
      {/* Background Pattern */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "url('data:image/svg+xml,%3Csvg%20width=%2760%27%20height=%2760%27%20viewBox=%270%200%2060%2060%27%20xmlns=%27http://www.w3.org/2000/svg%27%3E%3Cg%20fill=%27none%27%20fill-rule=%27evenodd%27%3E%3Cg%20fill=%27%239C92AC%27%20fill-opacity=%270.05%27%3E%3Ccircle%20cx=%2730%27%20cy=%2730%27%20r=%272%27/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')",
        }}
      ></div>
      
      <div className="relative max-w-lg mx-auto">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl mb-4 shadow-xl">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Join SkillSwap</h1>
          <p className="text-gray-600 dark:text-gray-400">Create your account and start connecting</p>
        </div>

        {/* Signup Card */}
        <div className="bg-white dark:bg-slate-800 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-2xl">
          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 flex items-center gap-3 text-red-600 dark:text-red-400">
              <X className="w-5 h-5 flex-shrink-0" />
              {error === 'Email already registered' ? (
                <p className="text-sm">
                  Email already registered. Please <Link to="/login" className="underline hover:text-red-700">login</Link> instead.
                </p>
              ) : (
                <p className="text-sm">{error}</p>
              )}
            </div>
          )}
          {showVerifyNotice && (
            <div className="p-6 sm:p-8 bg-slate-50 dark:bg-white/5 border border-purple-200 dark:border-purple-500/20 rounded-3xl text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Mail className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Verify Your Email
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                We've sent a verification link to{" "}
                <span className="font-semibold text-purple-600 dark:text-purple-400">
                  {formData.email}
                </span>
                . Please click the link to activate your account.
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Can't find the email? Check your spam/junk or promotions folder.
              </p>

              {devVerificationLink && (
                <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 text-xs">
                  <p className="font-semibold text-purple-700 dark:text-purple-300 mb-1">
                    Local Dev Mode — Verify directly:
                  </p>
                  <a
                    href={devVerificationLink}
                    className="inline-block px-3 py-1.5 rounded-lg bg-purple-600 text-white font-semibold hover:bg-purple-700 transition"
                  >
                    Verify Email Now
                  </a>
                </div>
              )}

              {resendStatus.message && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center justify-center gap-2 ${
                    resendStatus.isSuccess
                      ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20"
                      : "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20"
                  }`}
                >
                  {resendStatus.isSuccess ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <X className="w-4 h-4 flex-shrink-0" />
                  )}
                  <span>{resendStatus.message}</span>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center items-center">
                <button
                  type="button"
                  onClick={handleResendInSignup}
                  disabled={isResending}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-gray-100 hover:bg-gray-200 dark:bg-white/10 dark:hover:bg-white/15 text-gray-800 dark:text-white transition-colors disabled:opacity-50"
                >
                  {isResending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Resend Verification Email
                    </>
                  )}
                </button>

                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-lg shadow-purple-500/25"
                >
                  Go to Login
                </Link>
              </div>
            </div>
          )}
          {!showVerifyNotice && (
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Username Input */}
            <div className="space-y-2">
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={formData.username}
                onChange={handleChange}
                className="block w-full px-4 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                placeholder="JohnDoe"
              />
            </div>

            {/* Email Input */}
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="block w-full px-4 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                placeholder="you@example.com"
              />
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="block w-full px-4 pr-12 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                  placeholder="••••••••"
                />
                <button
                  tabIndex={-1}
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password Input */}
            <div className="space-y-2">
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="block w-full px-4 pr-12 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                  placeholder="••••••••"
                />
                <button
                  tabIndex={-1}
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Skills Selection */}
            <div className="relative space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Skills</label>

              {/* Selected Skills */}
              {formData.skills.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {formData.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 rounded-full text-sm border border-purple-200 dark:border-purple-500/30"
                    >
                      {skill}
                      <button type="button" onClick={() => removeSkill('skills', skill)} className="hover:text-red-500 transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Skills Dropdown Trigger */}
              <button
                type="button"
                onClick={() => setShowSkillsDropdown(!showSkillsDropdown)}
                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-500 dark:text-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 flex items-center justify-between"
              >
                <span>Select or add skills...</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showSkillsDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Skills Dropdown */}
              {showSkillsDropdown && (
                <div className="absolute z-10 mt-2 w-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/10 rounded-2xl shadow-2xl">
                  <div className="p-4">
                    <div className="flex gap-2 mb-4">
                      <input
                        type="text"
                        value={customInputs.skills}
                        onChange={(e) => handleCustomInputChange('skills', e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill('skills'); } }}
                        placeholder="Add custom skill..."
                        className="flex-1 px-3 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                      <button
                        type="button"
                        onClick={() => addCustomSkill('skills')}
                        className="px-3 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl text-sm hover:from-purple-600 hover:to-pink-600 transition-all duration-200 flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" />
                        Add
                      </button>
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {PREDEFINED_SKILLS.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl text-sm text-gray-700 dark:text-gray-300 flex items-center justify-between transition-colors"
                        >
                          {skill}
                          {formData.skills.includes(skill) && <Check className="w-4 h-4 text-purple-500" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Offered Skills</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {formData.offeredSkills.map((skill) => (
                  <span key={skill} className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-full text-sm border border-blue-200 dark:border-blue-500/30">
                    {skill}
                    <button type="button" onClick={() => removeSkill('offeredSkills', skill)} className="hover:text-red-500 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInputs.offeredSkills}
                  onChange={(e) => handleCustomInputChange('offeredSkills', e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill('offeredSkills'); } }}
                  placeholder="Add skills you can teach..."
                  className="flex-1 px-3 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm"
                />
                <button type="button" onClick={() => addCustomSkill('offeredSkills')} className="px-3 py-2 bg-blue-600 text-white rounded-xl text-sm">Add</button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Desired Skills</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {formData.desiredSkills.map((skill) => (
                  <span key={skill} className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 rounded-full text-sm border border-emerald-200 dark:border-emerald-500/30">
                    {skill}
                    <button type="button" onClick={() => removeSkill('desiredSkills', skill)} className="hover:text-red-500 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInputs.desiredSkills}
                  onChange={(e) => handleCustomInputChange('desiredSkills', e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill('desiredSkills'); } }}
                  placeholder="Add skills you want to learn..."
                  className="flex-1 px-3 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm"
                />
                <button type="button" onClick={() => addCustomSkill('desiredSkills')} className="px-3 py-2 bg-emerald-600 text-white rounded-xl text-sm">Add</button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="skillContext" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Skill Context</label>
                <span className="text-xs text-gray-400">{(formData.skillContext || '').length}/1000</span>
              </div>
              <textarea
                id="skillContext"
                name="skillContext"
                maxLength={1000}
                value={formData.skillContext}
                onChange={handleChange}
                rows={3}
                className="block w-full px-4 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 resize-none"
                placeholder="Describe your learning focus or current projects..."
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="skillLevel" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Skill Level</label>
              <select
                id="skillLevel"
                name="skillLevel"
                value={formData.skillLevel}
                onChange={handleChange}
                className="block w-full px-4 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Learning Goals</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {formData.learningGoals.map((goal) => (
                  <span key={goal} className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 rounded-full text-sm border border-amber-200 dark:border-amber-500/30">
                    {goal}
                    <button type="button" onClick={() => removeSkill('learningGoals', goal)} className="hover:text-red-500 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInputs.learningGoals}
                  onChange={(e) => handleCustomInputChange('learningGoals', e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill('learningGoals'); } }}
                  placeholder="Add a learning goal..."
                  className="flex-1 px-3 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm"
                />
                <button type="button" onClick={() => addCustomSkill('learningGoals')} className="px-3 py-2 bg-amber-600 text-white rounded-xl text-sm">Add</button>
              </div>
            </div>

            {/* Bio Input */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Bio
                </label>
                <span className="text-xs text-gray-400">{(formData.bio || '').length}/1000</span>
              </div>
              <textarea
                id="bio"
                name="bio"
                maxLength={1000}
                required
                value={formData.bio}
                onChange={handleChange}
                rows={3}
                className="block w-full px-4 py-3.5 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 resize-none"
                placeholder="Tell us about yourself..."
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center px-4 py-3.5 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>
          )}
        </div>

        {/* Sign In Link */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 dark:text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-500 dark:hover:text-purple-300 transition-colors">
              Sign In
            </Link>
          </p>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            By creating an account, you agree to our{' '}
            <Link to="/terms" className="underline hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="underline hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default SignUp
