# UNDERGROUND Operations Guide

## Our Mission

UNDERGROUND is a private, secure social platform for the cannabis and psychedelic communities. We provide a safe space for users to connect, share knowledge, and support each other while maintaining the highest standards of privacy and security.

## Core Values

1. **Privacy First**: We prioritize user privacy in every aspect of our platform
2. **Community**: We foster a supportive, educational community
3. **Harm Reduction**: We promote responsible use and education
4. **Decentralization**: We believe in distributed systems that resist censorship
5. **Innovation**: We continuously improve our platform with cutting-edge technology

## Platform Overview

### Target Audience

UNDERGROUND serves several key communities:

1. **Cannabis Enthusiasts**: Recreational and medicinal users
2. **Psychedelic Explorers**: Those interested in psychedelics for wellness and growth
3. **Vendors**: Businesses in the cannabis and psychedelic space
4. **Advocates**: Those working toward policy reform and education
5. **Researchers**: People studying the benefits and applications of these substances

### Key Features

1. **Private Social Network**: Connect with like-minded individuals
2. **Encrypted Messaging**: Communicate securely with end-to-end encryption
3. **Business Profiles**: Discover and connect with vendors
4. **Educational Content**: Access harm reduction and educational resources
5. **Community Groups**: Join specialized interest groups

## User Roles and Permissions

UNDERGROUND has a comprehensive role system:

### User Roles

1. **User**: Standard user account
2. **Vendor**: Business account with additional features
3. **Moderator**: Community moderators with limited admin capabilities
4. **Admin**: Full administrative access
5. **Superadmin**: System-level access and configuration

### Role Capabilities

| Feature | User | Vendor | Moderator | Admin | Superadmin |
|---------|------|--------|-----------|-------|------------|
| Create Posts | ✅ | ✅ | ✅ | ✅ | ✅ |
| Send Messages | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create Business | ❌ | ✅ | ✅ | ✅ | ✅ |
| Moderate Content | ❌ | ❌ | ✅ | ✅ | ✅ |
| Manage Users | ❌ | ❌ | ✅ | ✅ | ✅ |
| System Settings | ❌ | ❌ | ❌ | ✅ | ✅ |
| Role Management | ❌ | ❌ | ❌ | ❌ | ✅ |

## Content Guidelines

### Allowed Content

1. **Educational**: Information about cannabis and psychedelics
2. **Harm Reduction**: Safety practices and responsible use
3. **Community Support**: Personal experiences and support
4. **Legal Advocacy**: Information about legal reform
5. **Scientific Research**: Studies and research findings

### Prohibited Content

1. **Illegal Activities**: Content promoting illegal activities
2. **Sales Solicitation**: Direct sales outside of verified vendors
3. **Harmful Misinformation**: Dangerous or misleading information
4. **Harassment**: Bullying or targeting other users
5. **Spam**: Repetitive or irrelevant content

## Moderation Workflow

### Content Flagging

1. Users can report inappropriate content
2. Reported content is sent to the moderation queue
3. Moderators review flagged content
4. Action is taken based on content guidelines

### Moderation Actions

1. **Approve**: Content meets guidelines
2. **Remove**: Content violates guidelines
3. **Warn User**: Issue warning to content creator
4. **Suspend User**: Temporary account suspension
5. **Ban User**: Permanent account removal

### Admin Workflow

1. Review new KYC requests stored in `onx_kyc_requests`
2. Approve or reject submissions and update the user's verification status
3. Monitor reputation scores via `onx_reputation`
4. Adjust scores or apply bans for repeated violations

## Security Practices

### Data Protection

1. **End-to-End Encryption**: Messages are encrypted
2. **Decentralized Storage**: Data is distributed across peers
3. **Minimal Data Collection**: We only collect essential information
4. **Regular Security Audits**: Ongoing security testing
5. **Transparent Practices**: Clear communication about data handling

### Privacy Features

1. **Private Profiles**: Users control profile visibility
2. **Anonymous Interactions**: Option for anonymous participation
3. **Secure Messaging**: Encrypted direct messages
4. **Data Control**: Users own and control their data
5. **No Tracking**: No invasive tracking or analytics

## Technical Operations

### Deployment Process

1. **Development**: Local testing and development
2. **Staging**: Testing in a production-like environment
3. **Production**: Deployment to production servers
4. **Monitoring**: Continuous monitoring for issues
5. **Feedback**: Collection and implementation of user feedback

### Maintenance Schedule

1. **Weekly Updates**: Minor fixes and improvements
2. **Monthly Releases**: Feature updates and enhancements
3. **Quarterly Security Audits**: Comprehensive security reviews
4. **Annual Platform Review**: Major version updates

## Community Management

### Community Building

1. **Welcome Process**: Onboarding for new users
2. **Featured Content**: Highlighting valuable contributions
3. **Community Events**: Virtual gatherings and discussions
4. **Recognition Program**: Acknowledging positive contributors
5. **Feedback Channels**: Multiple ways to provide input

### Conflict Resolution

1. **Clear Guidelines**: Transparent community standards
2. **Fair Moderation**: Consistent application of rules
3. **Appeal Process**: System for contesting moderation decisions
4. **Mediation**: Resolving disputes between users
5. **Progressive Discipline**: Escalating responses to violations

## Business Model

### Sustainability

UNDERGROUND operates on a sustainable business model that prioritizes user privacy:

1. **Premium Memberships**: Enhanced features for subscribers
2. **Business Profiles**: Paid features for vendors
3. **Marketplace Fees**: Small percentage of marketplace transactions
4. **Community Support**: Optional donations from users
5. **Partnerships**: Collaborations with aligned organizations

### Ethical Principles

1. **No Data Selling**: We never sell user data
2. **Transparent Pricing**: Clear communication about costs
3. **Value-First**: Free core features for all users
4. **Community Reinvestment**: Profits support platform improvements
5. **Ethical Partnerships**: We only partner with aligned organizations

## Growth Strategy

### User Acquisition

1. **Word of Mouth**: Organic growth through user recommendations
2. **Community Partnerships**: Collaborations with existing communities
3. **Educational Content**: Valuable resources that attract users
4. **Vendor Network**: Business partnerships that bring their customers
5. **Advocacy Groups**: Connections with cannabis and psychedelic advocates

### Retention Strategy

1. **Continuous Improvement**: Regular platform enhancements
2. **Community Engagement**: Active community management
3. **Valuable Content**: Regular addition of useful resources
4. **User Feedback**: Implementing user suggestions
5. **Reward Systems**: Recognition for positive contributions

## Legal Compliance

### Regulatory Approach

1. **Terms of Service**: Clear user agreements
2. **Privacy Policy**: Transparent data practices
3. **Age Verification**: Ensuring adult-only access
4. **Geographic Restrictions**: Compliance with local laws
5. **Content Guidelines**: Clear rules about acceptable content

### Risk Management

1. **Legal Counsel**: Ongoing legal guidance
2. **Policy Updates**: Regular review of terms and policies
3. **Compliance Monitoring**: Tracking regulatory changes
4. **User Education**: Clear communication about legal boundaries
5. **Rapid Response**: Quick adaptation to legal developments

## Crisis Management

### Potential Scenarios

1. **Security Breach**: Data compromise or unauthorized access
2. **Legal Challenges**: Regulatory or law enforcement actions
3. **Platform Outages**: Technical failures or service disruptions
4. **Community Conflicts**: Significant disputes or controversies
5. **External Threats**: Attempts to compromise the platform

### Response Protocol

1. **Immediate Assessment**: Rapid evaluation of the situation
2. **Containment**: Limiting the impact of the crisis
3. **Communication**: Transparent updates to affected parties
4. **Resolution**: Implementing solutions to address the crisis
5. **Review**: Post-crisis analysis and improvement

## Communication Channels

### Internal Communication

1. **Team Messaging**: Secure team communication platform
2. **Weekly Meetings**: Regular team coordination
3. **Documentation**: Comprehensive internal knowledge base
4. **Task Management**: Clear assignment and tracking of responsibilities
5. **Emergency Protocol**: Rapid response system for critical issues

### User Communication

1. **Platform Announcements**: In-app notifications for important updates
2. **Email Updates**: Optional email communications
3. **Support System**: Responsive user support
4. **Community Forums**: Spaces for user discussion and feedback
5. **Social Media**: Limited external presence for major announcements

## Future Vision

UNDERGROUND aims to become the premier private community for cannabis and psychedelic enthusiasts while maintaining our core values:

1. **Expanded Education**: Comprehensive learning resources
2. **Enhanced Privacy**: Cutting-edge privacy technologies
3. **Global Community**: Worldwide user base with local focus
4. **Policy Influence**: Positive impact on drug policy reform
5. **Technological Leadership**: Setting standards for secure social platforms

By staying true to our mission and values, UNDERGROUND will continue to provide a safe, supportive environment for our community while pushing the boundaries of what's possible in privacy-focused social networking.
