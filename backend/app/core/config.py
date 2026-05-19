from pydantic_settings import BaseSettings
from typing import List, Optional

class Settings(BaseSettings):
    # Database
    mysql_host: str = "mysql"
    mysql_port: int = 3306
    mysql_user: str = "blog_user"
    mysql_password: str = "password"
    mysql_db: str = "blog_db"
    
    # Redis
    redis_host: str = "redis"
    redis_port: int = 6379
    redis_password: Optional[str] = None
    
    # JWT
    secret_key: str = "your-secret-key"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # App
    debug: bool = False
    allowed_hosts: List[str] = ["*"]
    
    @property
    def database_url(self) -> str:
        return f"mysql+pymysql://{self.mysql_user}:{self.mysql_password}@{self.mysql_host}:{self.mysql_port}/{self.mysql_db}"
    
    class Config:
        env_file = ".env"

settings = Settings()
