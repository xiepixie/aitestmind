"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Plus, Pencil, Trash2, Search } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"

interface User {
  id: string
  loginName: string
  username: string | null
  email: string | null
  role: string
  status: string
  canCreateAgent: boolean
  canEditSkill: boolean
  canConfigureMcp: boolean
  canViewCosts: boolean
  createdAt: string
  updatedAt: string
  lastLoginAt: string | null
}

export default function UsersPage() {
  const router = useRouter()
  const { toast } = useToast()
  const t = useTranslations('users')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  
  const [formData, setFormData] = useState({
    loginName: "",
    username: "",
    password: "",
    email: "",
    role: "user",
    status: "active",
    canCreateAgent: true,
    canEditSkill: true,
    canConfigureMcp: true,
    canViewCosts: true,
  })

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/login")
        return
      }

      const params = new URLSearchParams()
      if (searchTerm) params.append("search", searchTerm)
      if (roleFilter && roleFilter !== "all") params.append("role", roleFilter)
      if (statusFilter && statusFilter !== "all") params.append("status", statusFilter)

      const response = await fetch(`/api/users?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.status === 401) {
        router.push("/login")
        return
      }

      if (!response.ok) {
        throw new Error("获取用户列表失败")
      }

      const data = await response.json()
      setUsers(data.users)
    } catch (error) {
      toast({
        variant: "destructive",
        title: t('createFailed'),
        description: t('createFailed'),
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [searchTerm, roleFilter, statusFilter])

  const handleCreate = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "创建用户失败")
      }

      toast({
        title: t('createSuccess'),
        description: t('createSuccess'),
      })

      setCreateDialogOpen(false)
      setFormData({
        loginName: "",
        username: "",
        password: "",
        email: "",
        role: "user",
        status: "active",
        canCreateAgent: true,
        canEditSkill: true,
        canConfigureMcp: true,
        canViewCosts: true,
      })
      fetchUsers()
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: t('createFailed'),
        description: error.message,
      })
    }
  }

  const handleEdit = async () => {
    if (!selectedUser?.id) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "更新用户失败")
      }

      toast({
        title: t('updateSuccess'),
        description: t('updateSuccess'),
      })

      setEditDialogOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: t('updateFailed'),
        description: error.message,
      })
    }
  }

  const handleDelete = async () => {
    if (!selectedUser?.id) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "删除用户失败")
      }

      toast({
        title: t('deleteSuccess'),
        description: t('deleteSuccess'),
      })

      setDeleteDialogOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: t('deleteFailed'),
        description: error.message,
      })
    }
  }

  const openEditDialog = (user: User) => {
    setSelectedUser(user)
    setFormData({
      loginName: user.loginName,
      username: user.username || "",
      password: "",
      email: user.email || "",
      role: user.role,
      status: user.status,
      canCreateAgent: user.canCreateAgent !== undefined ? user.canCreateAgent : true,
      canEditSkill: user.canEditSkill !== undefined ? user.canEditSkill : true,
      canConfigureMcp: user.canConfigureMcp !== undefined ? user.canConfigureMcp : true,
      canViewCosts: user.canViewCosts !== undefined ? user.canViewCosts : true,
    })
    setEditDialogOpen(true)
  }

  const openDeleteDialog = (user: User) => {
    setSelectedUser(user)
    setDeleteDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto">
      <div className="p-6 space-y-6">
        {/* 标题和操作栏 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{t('title')}</h1>
            <p className="text-muted-foreground mt-2">
              {t('description')}
            </p>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                {t('createUser')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('createTitle')}</DialogTitle>
                <DialogDescription>
                  {t('createDescription')}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="create-loginName">
                    {t('loginName')} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="create-loginName"
                    value={formData.loginName}
                    onChange={(e) =>
                      setFormData({ ...formData, loginName: e.target.value })
                    }
                    placeholder={t('loginNamePlaceholder')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-password">
                    {t('password')} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="create-password"
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder={t('passwordMinLength')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-username">{t('username')}</Label>
                  <Input
                    id="create-username"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    placeholder={t('optional')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-email">{t('email')}</Label>
                  <Input
                    id="create-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder={t('optional')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-role">{t('role')}</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value) =>
                      setFormData({ ...formData, role: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">{t('roleUser')}</SelectItem>
                      <SelectItem value="admin">{t('roleAdmin')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-status">{t('status')}</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">{t('statusActive')}</SelectItem>
                      <SelectItem value="inactive">{t('statusInactive')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2 pt-2 border-t border-border">
                  <Label className="text-xs font-semibold text-muted-foreground block mb-2">{t('aiPermissions') || 'AI 功能权限'}</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="create-perm-agent"
                        checked={formData.canCreateAgent}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, canCreateAgent: !!checked })
                        }
                      />
                      <Label htmlFor="create-perm-agent" className="text-xs cursor-pointer font-normal">
                        {t('permAgentDesc') || '创建 Agent'}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="create-perm-skill"
                        checked={formData.canEditSkill}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, canEditSkill: !!checked })
                        }
                      />
                      <Label htmlFor="create-perm-skill" className="text-xs cursor-pointer font-normal">
                        {t('permSkillDesc') || '编辑 Skill'}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="create-perm-mcp"
                        checked={formData.canConfigureMcp}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, canConfigureMcp: !!checked })
                        }
                      />
                      <Label htmlFor="create-perm-mcp" className="text-xs cursor-pointer font-normal">
                        {t('permMcpDesc') || '配置 MCP 工具'}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="create-perm-costs"
                        checked={formData.canViewCosts}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, canViewCosts: !!checked })
                        }
                      />
                      <Label htmlFor="create-perm-costs" className="text-xs cursor-pointer font-normal">
                        {t('permCostsDesc') || '查看 Token 成本'}
                      </Label>
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setCreateDialogOpen(false)}
                >
                  {t('cancel')}
                </Button>
                <Button onClick={handleCreate}>{t('createUser')}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* 筛选栏 */}
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder={t('roleFilter')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allRoles')}</SelectItem>
              <SelectItem value="user">{t('roleUser')}</SelectItem>
              <SelectItem value="admin">{t('roleAdmin')}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder={t('statusFilter')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allStatus')}</SelectItem>
              <SelectItem value="active">{t('statusActive')}</SelectItem>
              <SelectItem value="inactive">{t('statusInactive')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 用户表格 */}
        <div className="border border-border rounded-lg [&_tr]:border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('loginName')}</TableHead>
                <TableHead>{t('username')}</TableHead>
                <TableHead>{t('email')}</TableHead>
                <TableHead>{t('role')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead>{t('aiPermissions') || 'AI 权限'}</TableHead>
                <TableHead>{t('createdAt')}</TableHead>
                <TableHead>{t('lastLoginAt')}</TableHead>
                <TableHead className="text-right">{t('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    {t('noUsers')}
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.loginName}</TableCell>
                    <TableCell>{user.username || "-"}</TableCell>
                    <TableCell>{user.email || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                        {user.role === "admin" ? t('roleAdmin') : t('roleUser')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.status === "active" ? "default" : "destructive"}>
                        {user.status === "active" ? t('statusActive') : t('statusInactive')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {user.canCreateAgent && (
                          <Badge variant="outline" className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px]">
                            {t('permAgent') || 'Agent'}
                          </Badge>
                        )}
                        {user.canEditSkill && (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                            {t('permSkill') || 'Skill'}
                          </Badge>
                        )}
                        {user.canConfigureMcp && (
                          <Badge variant="outline" className="bg-amber-500/10 text-amber-450 border border-amber-500/20 text-[10px]">
                            {t('permMcp') || 'MCP'}
                          </Badge>
                        )}
                        {user.canViewCosts && (
                          <Badge variant="outline" className="bg-rose-500/10 text-rose-450 border border-rose-500/20 text-[10px]">
                            {t('permCosts') || 'Costs'}
                          </Badge>
                        )}
                        {!user.canCreateAgent && !user.canEditSkill && !user.canConfigureMcp && !user.canViewCosts && (
                          <span className="text-[10px] text-muted-foreground">-</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(user.createdAt).toLocaleString("zh-CN")}
                    </TableCell>
                    <TableCell>
                      {user.lastLoginAt
                        ? new Date(user.lastLoginAt).toLocaleString("zh-CN")
                        : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(user)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openDeleteDialog(user)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* 编辑对话框 */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('editTitle')}</DialogTitle>
              <DialogDescription>
                {t('editDescription')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-loginName">
                  {t('loginName')} <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-loginName"
                  value={formData.loginName}
                  onChange={(e) =>
                    setFormData({ ...formData, loginName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-password">{t('password')}</Label>
                <Input
                  id="edit-password"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder={t('passwordPlaceholder')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-username">{t('username')}</Label>
                <Input
                  id="edit-username"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  placeholder={t('optional')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">{t('email')}</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role">{t('role')}</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) =>
                    setFormData({ ...formData, role: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">{t('roleUser')}</SelectItem>
                    <SelectItem value="admin">{t('roleAdmin')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-status">{t('status')}</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) =>
                    setFormData({ ...formData, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('statusActive')}</SelectItem>
                    <SelectItem value="inactive">{t('statusInactive')}</SelectItem>
                  </SelectContent>
                 </Select>
              </div>

              <div className="space-y-2 pt-2 border-t border-border">
                <Label className="text-xs font-semibold text-muted-foreground block mb-2">{t('aiPermissions') || 'AI 功能权限'}</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-perm-agent"
                      checked={formData.canCreateAgent}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, canCreateAgent: !!checked })
                      }
                    />
                    <Label htmlFor="edit-perm-agent" className="text-xs cursor-pointer font-normal">
                      {t('permAgentDesc') || '创建 Agent'}
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-perm-skill"
                      checked={formData.canEditSkill}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, canEditSkill: !!checked })
                      }
                    />
                    <Label htmlFor="edit-perm-skill" className="text-xs cursor-pointer font-normal">
                      {t('permSkillDesc') || '编辑 Skill'}
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-perm-mcp"
                      checked={formData.canConfigureMcp}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, canConfigureMcp: !!checked })
                      }
                    />
                    <Label htmlFor="edit-perm-mcp" className="text-xs cursor-pointer font-normal">
                      {t('permMcpDesc') || '配置 MCP 工具'}
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-perm-costs"
                      checked={formData.canViewCosts}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, canViewCosts: !!checked })
                      }
                    />
                    <Label htmlFor="edit-perm-costs" className="text-xs cursor-pointer font-normal">
                      {t('permCostsDesc') || '查看 Token 成本'}
                    </Label>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
              >
                {t('cancel')}
              </Button>
              <Button onClick={handleEdit}>{t('save')}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除确认对话框 */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('deleteTitle')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('deleteDescription', { loginName: selectedUser?.username || selectedUser?.loginName || '' })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>{t('confirm')}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}

