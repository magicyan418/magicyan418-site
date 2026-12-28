---
tags:
  - cloudflare
  - 技术
date: 2026/1/27
---
## 内网穿透
是指通过公网服务器，把外部网络的访问请求转发到内网中的设备或服务。  
它解决了内网没有公网 IP、外网无法直接访问的问题。  
常用于本地开发调试、第三方回调和远程访问内网服务。

## Cloudflare Tunnel
使用前提: 已有域名并已添加到 **Cloudflare**。

1. 登录 [Cloudflare One](https://one.dash.cloudflare.com/)
2. 导航到 `网络` (`Network`) -> `连接器` (`Tunnels`)，点击 `创建隧道`

   ![](../images/Cloudflare-Tunnel-1.png)
   ![](../images/Cloudflare-Tunnel-2.png)
   ![](../images/Cloudflare-Tunnel-3.png)
   ![](../images/Cloudflare-Tunnel-5.png)
   ![](../images/Cloudflare-Tunnel-4.png)

3. 启动/重启隧道

   ![](../images/Cloudflare-Tunnel-6.png)

如果看到隧道状态为失败的情况，可以进入 cmd 进行重启:
``` cmd
cloudflared login // 登录授权
cloudflared tunnel list // 查看隧道列表
cloudflared tunnel run magicyan418 // 启动隧道
cloudflared.exe service install eyJh... // 如果启动隧道失败重新用token安装启动
```
